'use strict';
// Native HTML keeps the download, code entry and browser permissions usable
// with mouse, keyboard and accessibility tools outside the pixel renderer.
function forceFeedbackSetup() {
  const dialog = document.querySelector('#ffb');
  const button = document.querySelector('#ffb-open');
  const install = document.querySelector('#ffb-install');
  const form = dialog.querySelector('form');
  const submit = form.querySelector('button');
  const code = dialog.querySelector('input');
  const status = document.querySelector('#ffb-status');
  const { bridge, options } = wheel;
  document.querySelector('#ffb-prompt').textContent = bridge.hosted ?
    'Enter the six digits from the helper and select Connect. Allow local access if prompted.' :
    bridge.local ? 'Select Connect to use the local helper.' :
    'Pair on the Rallye 98 website or open the game on localhost port 9898.';
  form.hidden = !bridge.local && !bridge.hosted;
  const messages = {
    'CHECK CODE': 'That code didn’t match. Check the helper window and try again.',
    'RESTART HELPER': 'Too many attempts. Restart the helper for a fresh code.',
    'HELPER IN USE': 'Another game tab is using the helper. Close it and retry.',
    'ACCESS BLOCKED': 'Check local network permissions for this site and try again.',
    'OFFLINE': 'Cannot reach the helper. Keep its window open and allow local network access in Chrome’s site settings, then retry.',
    'OPEN TIMEOUT': 'Chrome did not connect. Allow local network access for this site and make sure the helper is running.',
    'SCAN TIMEOUT': 'The helper didn’t return a device list. Restart it, check your USB devices and drivers, then use the new code.',
    'LINK LOST': 'Lost contact with the helper. Check its window for errors and reconnect.',
    'INVALID RESPONSE': 'Unexpected reply. Check that the latest Rallye 98 helper is running.',
    'HELPER ERROR': 'The helper reported an error. Check its window, then restart it and enter the new code.',
    'CONNECTING': 'Connecting to the helper… Allow local network access if asked.',
    'DETECTING': 'Waiting for the helper to check the code and scan USB devices…',
    'CONNECTED': 'Connected. Bind steering in Wheel setup before arming force feedback.',
    'NO CONSTANT FORCE': 'Connected for inputs. The driver could not start force feedback.',
  };
  let previousStatus, originalSource, connecting = false, rowY;
  function connected() {
    return bridge.status === 'CONNECTED' || bridge.status === 'NO CONSTANT FORCE';
  }
  function refresh() {
    button.hidden = screen !== 'menu';
    install.hidden = panelPage !== 'force' || !(screen === 'options' || paused);
    if (!dialog.open) {
      if (previousStatus === 'CONNECTED' && bridge.status === 'LINK LOST')
        toast('HELPER DISCONNECTED   /   RECONNECT IN FFB SETUP');
      previousStatus = bridge.status;
      return;
    }
    if (previousStatus === bridge.status) return;
    previousStatus = bridge.status;
    const waiting = ['CONNECTING', 'DETECTING'].includes(bridge.status);
    submit.disabled = code.readOnly = waiting;
    submit.textContent = waiting ? 'Connecting…' : connected() ? 'Wheel setup' : 'Connect';
    code.disabled = code.hidden = !bridge.hosted || connected();
    const idle = !connecting && ['OFFLINE', 'PAIR IN FFB SETUP'].includes(bridge.status);
    status.textContent = idle ? '' : messages[bridge.status] || 'No connection. Check the helper window and try again.';
    if (connected() && connecting) {
      storeOptions();
      originalSource = 'local';
      connecting = false;
      showWheel();
    } else if (connecting) {
      status.scrollIntoView({ block: 'nearest' });
      if (!waiting && bridge.hosted) code.select();
    }
  }
  function showWheel() {
    if (screen === 'menu') screen = 'options';
    openPage('wheel');
    dialog.close();
    toast(bridge.devices.length ? 'HELPER CONNECTED   /   DEVICES   ' + bridge.devices.length : 'HELPER CONNECTED   /   NO USB CONTROLLERS FOUND');
  }
  function open() {
    wheel.disarm();
    // Let Escape restore keyboard navigation to the game.
    button.blur();
    install.blur();
    originalSource = options.source;
    previousStatus = null;
    connecting = false;
    code.value = '';
    dialog.showModal();
    refresh();
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    if (connected()) return showWheel();
    connecting = true;
    options.source = 'local';
    bridge.pair(code.value);
    previousStatus = null;
    refresh();
  };
  dialog.onclose = () => {
    code.value = '';
    if (connecting) options.source = originalSource;
  };
  // Match the drawn row even when the game is scaled or letterboxed.
  function positionRow(x, y, width, height) {
    if (rowY === y) return;
    rowY = y;
    install.style.left = (x / 960 * 100) + '%';
    install.style.top = (y / 540 * 100) + '%';
    install.style.width = (width / 960 * 100) + '%';
    install.style.height = (height / 540 * 100) + '%';
  }
  button.onclick = install.onclick = open;
  dialog.querySelector('.close').onclick = () => dialog.close();
  return {
    open, refresh, positionRow,
    handles(target) { return dialog.open || target === button || target === install; },
    get active() { return dialog.open; },
  };
}
