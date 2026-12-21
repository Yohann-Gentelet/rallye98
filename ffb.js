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
  let previousStatus, originalSource, connecting = false, rowY;
  function connected() {
    return bridge.status === 'CONNECTED' || bridge.status === 'NO CONSTANT FORCE';
  }
  function refresh() {
    button.hidden = screen !== 'menu';
    install.hidden = panelPage !== 'force' || !(screen === 'options' || paused);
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
