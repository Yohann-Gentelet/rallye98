"""Optional local wheel input and steering force bridge for Rallye 98."""
import asyncio
import ctypes
import json
import math

import sdl2 as sdl
from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed

# Only the local game may take the wheel. No remote hosts, file URLs or LAN clients.
ORIGINS = ["http://localhost:9898", "http://127.0.0.1:9898"]
MAX_FORCE = 0.30
TIMEOUT = 0.1


class Steering:
    def __init__(self):
        self.target = None
        self.motor = None
        self.slot = -1
        self.running = False
        self.effect = sdl.SDL_HapticEffect()
        self.effect.constant.type = sdl.SDL_HAPTIC_CONSTANT
        self.effect.constant.direction.type = sdl.SDL_HAPTIC_STEERING_AXIS
        # The driver expires the effect even if this process stalls or dies.
        self.effect.constant.length = int(TIMEOUT * 1000)

    def stop(self):
        if self.running:
            sdl.SDL_HapticStopEffect(self.motor, self.slot)
            self.running = False

    def close(self):
        self.stop()
        if self.motor:
            if self.slot >= 0:
                sdl.SDL_HapticDestroyEffect(self.motor, self.slot)
            sdl.SDL_HapticClose(self.motor)
        self.motor = self.target = None
        self.slot = -1

    def apply(self, devices, target, force):
        if target not in devices:
            self.close()
            return "idle"
        if target != self.target:
            self.close()
            self.target = target
            self.motor = sdl.SDL_HapticOpenFromJoystick(devices[target])
            if self.motor and sdl.SDL_HapticQuery(self.motor) & sdl.SDL_HAPTIC_CONSTANT:
                self.effect.constant.level = 0
                self.slot = sdl.SDL_HapticNewEffect(self.motor, ctypes.byref(self.effect))
            if self.slot < 0:
                print("Constant force unavailable:", sdl.SDL_GetError())
        if self.slot < 0:
            return "unavailable"
        if not math.isfinite(force) or not force:
            self.stop()
            return "ready"
        self.effect.constant.level = round(32767 * max(-MAX_FORCE, min(MAX_FORCE, force)))
        if (sdl.SDL_HapticUpdateEffect(self.motor, self.slot, ctypes.byref(self.effect)) < 0 or
                sdl.SDL_HapticRunEffect(self.motor, self.slot, 1) < 0):
            print("Force feedback stopped:", sdl.SDL_GetError())
            self.close()
            return "error"
        self.running = True
        return "ready"


def sample(key, joystick):
    name = (sdl.SDL_JoystickName(joystick) or b"Joystick").decode(errors="replace")
    guid = bytes(sdl.SDL_JoystickGetGUID(joystick)).hex()
    return dict(index=key, id=guid + " " + name, name=name,
                axes=[sdl.SDL_JoystickGetAxis(joystick, i) / 32768
                      for i in range(sdl.SDL_JoystickNumAxes(joystick))],
                buttons=[sdl.SDL_JoystickGetButton(joystick, i)
                         for i in range(sdl.SDL_JoystickNumButtons(joystick))])


busy = False


async def session(socket):
    global busy
    if busy:
        await socket.close(1013, "Wheel already in use")
        return
    busy = True
    devices = {}
    steering = Steering()
    try:
        # One request per rendered frame, at most one outstanding. The device
        # instance ID changes on reconnection, so old torque cannot follow it.
        while True:
            try:
                request = await asyncio.wait_for(socket.recv(), TIMEOUT)
            except asyncio.TimeoutError:
                steering.stop()
                continue
            target, force = json.loads(request)
            sdl.SDL_PumpEvents()
            sdl.SDL_JoystickUpdate()
            for key, joystick in list(devices.items()):
                if not sdl.SDL_JoystickGetAttached(joystick):
                    steering.close()
                    force = 0
                    sdl.SDL_JoystickClose(devices.pop(key))
            for i in range(sdl.SDL_NumJoysticks()):
                key = sdl.SDL_JoystickGetDeviceInstanceID(i)
                if key >= 0 and key not in devices:
                    joystick = sdl.SDL_JoystickOpen(i)
                    if joystick:
                        devices[key] = joystick
            state = steering.apply(devices, target, force)
            await socket.send(json.dumps(dict(state=state, target=target,
                                              devices=[sample(k, j) for k, j in devices.items()])))
    except ConnectionClosed:
        pass
    finally:
        steering.close()
        for joystick in devices.values():
            sdl.SDL_JoystickClose(joystick)
        busy = False


async def main():
    sdl.SDL_SetHint(sdl.SDL_HINT_JOYSTICK_ALLOW_BACKGROUND_EVENTS, b"1")
    if sdl.SDL_Init(sdl.SDL_INIT_JOYSTICK | sdl.SDL_INIT_HAPTIC) < 0:
        raise RuntimeError(sdl.SDL_GetError())
    sdl.SDL_JoystickEventState(sdl.SDL_IGNORE)
    try:
        async with serve(session, "127.0.0.1", 9899, origins=ORIGINS, max_size=128, compression=None):
            print("Wheel bridge ready. Open http://localhost:9898 and select Local SDL in Wheel setup.")
            await asyncio.Future()
    finally:
        sdl.SDL_Quit()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
