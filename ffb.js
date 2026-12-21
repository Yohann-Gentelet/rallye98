'use strict';
// Native HTML keeps the download, code entry and browser permissions usable
// with mouse, keyboard and accessibility tools outside the pixel renderer.
function forceFeedbackSetup() {
  const dialog = document.querySelector('#ffb');
  const button = document.querySelector('#ffb-open');
  const form = dialog.querySelector('form');
  const submit = form.querySelector('button');
  const code = dialog.querySelector('input');
  const status = document.querySelector('#ffb-status');
  const { bridge, options } = wheel;
  document.querySelector('#ffb-prompt').textContent = bridge.hosted ?
    'Enter the six digits it displays. Allow local access if prompted.' :
    bridge.local ? 'Select Connect to use the local helper.' :
    'Pair on the Rallye 98 website or open the game on localhost port 9898.';
  form.hidden = !bridge.local && !bridge.hosted;
  const messages = {
    'CHECK CODE': 'That code didn’t match. Check the helper window and try again.',
    'RESTART HELPER': 'Too many attempts. Restart the helper for a fresh code.',
    'HELPER IN USE': 'Another game tab is using the helper. Close it and retry.',
    'ACCESS BLOCKED': 'Check local network permissions for this site and try again.',
    'OFFLINE': 'No response. Check that the helper is running and local access is allowed.',
    'CONNECTING': 'Connecting to the helper…',
    'CONNECTED': 'Connected. Bind steering in Wheel setup before arming force feedback.',
    'NO CONSTANT FORCE': 'Connected for inputs. The driver could not start force feedback.',
  };
  let previousStatus, originalSource, connecting = false;
  function connected() {
    return bridge.status === 'CONNECTED' || bridge.status === 'NO CONSTANT FORCE';
  }
  function refresh() {
    button.hidden = screen !== 'menu';
    if (!dialog.open || previousStatus === bridge.status) return;
    previousStatus = bridge.status;
    submit.disabled = bridge.status === 'CONNECTING';
    submit.textContent = connected() ? 'Wheel setup' : 'Connect';
    code.disabled = code.hidden = !bridge.hosted || connected();
    status.textContent = bridge.status === 'OFFLINE' && !connecting ? '' : messages[bridge.status] || '';
    if (connected() && connecting) {
      storeOptions();
      originalSource = 'local';
      connecting = false;
    }
  }
  function open() {
    wheel.disarm();
    originalSource = options.source;
    previousStatus = null;
    connecting = false;
    code.value = '';
    dialog.showModal();
    refresh();
  }
  form.onsubmit = (event) => {
    event.preventDefault();
    if (connected()) {
      if (screen === 'menu') screen = 'options';
      openPage('wheel');
      dialog.close();
      return;
    }
    connecting = true;
    options.source = 'local';
    bridge.pair(code.value);
    code.value = '';
    previousStatus = null;
    refresh();
  };
  dialog.onclose = () => {
    if (connecting) options.source = originalSource;
    button.blur();
  };
  button.onclick = open;
  dialog.querySelector('.close').onclick = () => dialog.close();
  return { open, refresh, get active() { return dialog.open; } };
}
