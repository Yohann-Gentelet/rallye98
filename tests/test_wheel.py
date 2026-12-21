"""Run from the repo root with python -m unittest discover -s tests -p test_wheel.py."""
import asyncio
import json
import unittest
from unittest.mock import AsyncMock, patch

from tools import wheel


class NativeWheel(unittest.IsolatedAsyncioTestCase):
    async def test_website_pairing(self):
        connect = wheel.website_handler("012345")
        socket = AsyncMock()
        socket.request.headers = {"Origin": wheel.SITES[0]}
        with patch.object(wheel, "session", new_callable=AsyncMock) as session:
            socket.recv.return_value = "654321"
            await connect(socket)
            session.assert_not_awaited()
            self.assertEqual(socket.close.call_args.args[0], 4401)
            socket.recv.return_value = "012345"
            await connect(socket)
            session.assert_awaited_once_with(socket)
            socket.recv.return_value = "654321"
            for _ in range(5):
                await connect(socket)
            self.assertEqual(socket.close.call_args.args[0], 4403)
            session.assert_awaited_once()

    def test_virtual_input(self):
        sdl = wheel.sdl
        self.assertEqual(sdl.SDL_Init(sdl.SDL_INIT_JOYSTICK), 0)
        self.addCleanup(sdl.SDL_Quit)
        index = sdl.SDL_JoystickAttachVirtual(sdl.SDL_JOYSTICK_TYPE_WHEEL, 2, 1, 0)
        self.assertGreaterEqual(index, 0)
        self.addCleanup(sdl.SDL_JoystickDetachVirtual, index)
        joystick = sdl.SDL_JoystickOpen(index)
        self.addCleanup(sdl.SDL_JoystickClose, joystick)
        sdl.SDL_JoystickSetVirtualAxis(joystick, 1, -16384)
        sdl.SDL_JoystickSetVirtualButton(joystick, 0, 1)
        sdl.SDL_JoystickUpdate()
        data = wheel.sample(index, joystick)
        self.assertEqual(data["axes"], [0, -0.5])
        self.assertEqual(data["buttons"], [1])

    async def test_force(self):
        # Never open a physical device. Exercise the actual session loop and
        # inspect the native effect sent for an over-range force request.
        ready = asyncio.Event()
        sdl = wheel.sdl
        effect = sdl.SDL_HapticEffect()
        with patch.object(wheel, "sdl") as fake:
            fake.SDL_HapticEffect.return_value = effect
            fake.SDL_HAPTIC_CONSTANT = sdl.SDL_HAPTIC_CONSTANT
            fake.SDL_HAPTIC_STEERING_AXIS = sdl.SDL_HAPTIC_STEERING_AXIS
            fake.SDL_HapticQuery.return_value = sdl.SDL_HAPTIC_CONSTANT
            fake.SDL_NumJoysticks.return_value = 1
            fake.SDL_JoystickGetDeviceInstanceID.return_value = 4
            fake.SDL_HapticNewEffect.return_value = 2
            fake.SDL_HapticUpdateEffect.return_value = 0
            fake.SDL_HapticRunEffect.return_value = 0
            fake.SDL_HapticStopEffect.side_effect = lambda *_: ready.set()
            queue = asyncio.Queue()
            replies = asyncio.Queue()

            class Socket:
                async def recv(self):
                    return await queue.get()

                async def send(self, data):
                    await replies.put(json.loads(data))

            with patch.object(wheel, "sample", return_value={}):
                task = asyncio.create_task(wheel.session(Socket()))
                try:
                    await queue.put('[4,-1]')
                    response = await asyncio.wait_for(replies.get(), 1)
                    self.assertEqual(response["state"], "ready")
                    self.assertEqual(effect.constant.level, -round(32767 * wheel.MAX_FORCE))
                    self.assertEqual(effect.constant.length, 100)
                    self.assertEqual(effect.constant.direction.type, sdl.SDL_HAPTIC_STEERING_AXIS)
                    await asyncio.wait_for(ready.wait(), 1)
                    fake.SDL_HapticStopEffect.assert_called_once()
                    await queue.put('[4,0.02]')
                    await asyncio.wait_for(replies.get(), 1)
                    self.assertGreater(effect.constant.level, 0)
                finally:
                    task.cancel()
                    with self.assertRaises(asyncio.CancelledError):
                        await task
            self.assertEqual(fake.SDL_HapticStopEffect.call_count, 2)
            fake.SDL_HapticDestroyEffect.assert_called_once()
            fake.SDL_HapticClose.assert_called_once()
