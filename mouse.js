'use strict';
// The HUD paints in 960 × 540 units. Keep hit areas in the same coordinates
// and rebuild them with the visible controls, including conditional rows.
function menuMouse(game) {
  const targets = [];
  let drawn, pointer, drag, pressed, scrollAt = 0;
  const state = () => [screen, panelPage, paused, race?.phase, started, !!wheel.capture].join('/');
  function begin() {
    drawn = state();
    targets.length = 0;
  }
  function point(event) {
    const box = game.getBoundingClientRect();
    const u = 2 * (event.clientX - box.left) / box.width - 1;
    const v = 2 * (event.clientY - box.top) / box.height - 1;
    // Sample the same curved faceplate as crt.js.
    const tube = game.classList.contains('crt');
    return {
      x: 480 * (1 + u * (tube ? 1 + .026 * v * v : 1)),
      y: 270 * (1 + v * (tube ? 1 + .036 * u * u : 1)),
    };
  }
  function hit(p) {
    if (!p || ffbSetup.active || drawn !== state()) return;
    return targets.findLast(t => p.x >= t.x && p.x < t.x + t.w && p.y >= t.y && p.y < t.y + t.h);
  }
  function add(x, y, w, h, action, focus, scroll) {
    targets.push({ x, y, w, h, action, focus, scroll });
  }
  // Split a pair of arrows, keeping the value on the right half.
  function adjust(x, y, w, h, split, focus, vertical = false) {
    const keys = vertical ? ['up', 'down'] : ['left', 'right'];
    add(x, y, w, h, p => command(p.x < split ? keys[0] : keys[1]), focus, keys);
  }
  function digit(x, y, w, h, focus) {
    add(x, y, w, h, p => command(p.y < y + h / 2 ? 'up' : 'down'), focus, ['up', 'down']);
  }
  // Use the actual pixel font, including its low-resolution metrics, for
  // multi-action ribbons. Share the space between neighbouring labels.
  function labels(parts, gap, x, y, size, align = 'center', height = 28, pad = 12) {
    const text = parts.map(([label]) => label).join(gap);
    const width = typeWidth(text, size);
    const left = align === 'center' ? x - width / 2 : x;
    let start = left - pad, prefix = '';
    parts.forEach(([label, key], i) => {
      prefix += label;
      const end = i === parts.length - 1 ? left + width + pad :
        left + (typeWidth(prefix, size) + typeWidth(prefix + gap, size)) / 2;
      const top = y - size * .4 - height / 2;
      if (Array.isArray(key)) {
        const mid = (start + end) / 2;
        add(start, top, mid - start, height, key[0]);
        add(mid, top, end - mid, height, key[1]);
      } else if (key) add(start, top, end - start, height, key);
      prefix += gap;
      start = end;
    });
    return text;
  }
  function end() {
    const t = hit(pointer);
    game.style.cursor = drag ? 'grabbing' : t ? 'pointer' : canOrbit(pointer) ? 'grab' : '';
    if (t && !t.focus) rect(ui, 'rgba(255,255,255,.16)', t.x, t.y, t.w, t.h);
  }
  function canOrbit(p) {
    return p && (screen === 'garage' || screen === 'tune') && p.x > 410 && p.y < 470;
  }
  function activate(action, p) {
    if (typeof action === 'function') action(p);
    else command(action);
  }
  game.addEventListener('pointermove', e => {
    pointer = ffbSetup.handles(e.target) ? null : point(e);
    if (drag && pointer) {
      if (e.buttons & 1) {
        drag.dx += pointer.x - drag.x;
        drag.dy += pointer.y - drag.y;
        Object.assign(drag, pointer);
        return;
      }
      drag = null;
    }
    // Only motion changes focus. A resting mouse must not fight the D-pad.
    hit(pointer)?.focus?.();
  });
  game.addEventListener('pointerleave', () => { pointer = drag = null; });
  game.addEventListener('pointerdown', e => {
    pressed = null;
    if (ffbSetup.handles(e.target) || e.button !== 0) return;
    const p = point(e);
    const t = hit(p);
    if (t) pressed = { state: drawn, target: t };
    else if (canOrbit(p)) {
      drag = { ...p, dx: 0, dy: 0 };
      game.setPointerCapture(e.pointerId);
    }
  });
  game.addEventListener('lostpointercapture', () => { drag = null; });
  game.addEventListener('click', e => {
    if (ffbSetup.handles(e.target) || e.button !== 0) return;
    const p = point(e), t = hit(p);
    // A drag, a changed page or a row moving under a held button must
    // never select another item on release.
    if (!t || !pressed || pressed.state !== drawn || pressed.target.x !== t.x || pressed.target.y !== t.y) return;
    t.focus?.();
    activate(t.action, p);
  });
  game.addEventListener('wheel', e => {
    if (!e.deltaY || e.ctrlKey || ffbSetup.handles(e.target)) return;
    const t = hit(point(e));
    if (!t?.scroll) return;
    e.preventDefault();
    if (performance.now() < scrollAt) return;
    scrollAt = performance.now() + 75;
    t.focus?.();
    activate(e.deltaY < 0 ? t.scroll[0] : t.scroll[1]);
  }, { passive: false });
  function orbit() {
    if (!drag) return [0, 0];
    const delta = [drag.dx, drag.dy];
    drag.dx = drag.dy = 0;
    return delta;
  }
  return { begin, add, adjust, digit, labels, end, orbit, handles: event => drag || hit(point(event)) };
}
