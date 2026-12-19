'use strict';
// DualSense lightbar as a shift light: green, then yellow, then red at the
// redline. The Gamepad API cannot reach the lightbar, so this opens the pad a
// second time through WebHID and sends it output reports that change only the
// lightbar, leaving the motors that haptics.js drives alone.
function lightbar() {
  const hid = navigator.hid,
    sony = 0x054c,
    // DualSense and DualSense Edge.
    products = [0x0ce6, 0x0df2],
    idle = [0, 0, 64],
    green = [0, 255, 0],
    yellow = [255, 160, 0],
    red = [255, 0, 0];
  let device = null,
    bluetooth = false,
    failed = false,
    busy = false,
    released = false,
    seq = 0,
    shown = null,
    sentAt = 0;
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  function crc32(bytes) {
    let c = 0xffffffff;
    for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  const ours = (d) => d.vendorId === sony && products.includes(d.productId);
  async function open(d) {
    if (device || !d) return;
    try {
      if (!d.opened) await d.open();
      device = d;
      // Over Bluetooth the pad takes the long 0x31 output report.
      bluetooth = d.collections.some((c) => c.outputReports?.some((r) => r.reportId === 0x31));
      released = false;
      shown = null;
      failed = false;
    } catch (error) {
      failed = true;
      console.warn('Lightbar unavailable', error);
    }
  }
  // The output report shared by USB and Bluetooth: only the lightbar flags set.
  function common([r, g, b]) {
    const out = new Uint8Array(47);
    out[1] = 0x04; // lightbar colour
    if (!released) {
      // Take the lightbar over from the firmware's own start-up fade.
      out[38] = 0x02;
      out[41] = 0x02;
    }
    out[44] = r;
    out[45] = g;
    out[46] = b;
    return out;
  }
  async function send(color) {
    if (!device || busy) return;
    busy = true;
    try {
      if (!bluetooth) await device.sendReport(0x02, common(color));
      else {
        const report = new Uint8Array(78);
        report[0] = 0x31;
        report[1] = seq << 4;
        seq = (seq + 1) & 15;
        report[2] = 0x10;
        report.set(common(color), 3);
        const crc = crc32([0xa2, ...report.subarray(0, 74)]);
        new DataView(report.buffer).setUint32(74, crc, true);
        await device.sendReport(0x31, report.subarray(1));
      }
      released = true;
      shown = color;
    } catch (error) {
      console.warn('Lightbar report failed', error);
      failed = true;
      device = null;
    }
    busy = false;
  }
  hid?.addEventListener('connect', (e) => ours(e.device) && open(e.device));
  hid?.addEventListener('disconnect', (e) => e.device === device && (device = null));
  return {
    // For the Options row: 'on', 'unpaired' (needs a click to allow it), 'error' or 'none' (no WebHID).
    get state() {
      return !hid ? 'none' : device ? 'on' : failed ? 'error' : 'unpaired';
    },
    // Reopen a pad granted before. With a click behind it and a DualSense on
    // the Gamepad API, ask for one not granted yet.
    async connect(gesture, dualsense) {
      if (!hid || device) return;
      const granted = (await hid.getDevices()).find(ours);
      if (granted) return open(granted);
      // Chrome's picker opens on every such click until the pad is allowed.
      if (!gesture || !dualsense) return;
      try {
        const [d] = await hid.requestDevice({ filters: products.map((productId) => ({ vendorId: sony, productId })) });
        await open(d);
      } catch (error) {
        console.warn('Lightbar permission', error);
      }
    },
    // Three steps off the engine speed while driving, the pad's own blue otherwise.
    frame(now, rpm, live) {
      if (!device) return;
      const color = !live ? idle : rpm >= redline - 800 ? red : rpm >= redline - 2000 ? yellow : green;
      // Resend now and then in case something else set the lightbar.
      if (color !== shown || now - sentAt > 1000) {
        sentAt = now;
        send(color);
      }
    },
  };
}
