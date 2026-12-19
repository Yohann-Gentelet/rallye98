'use strict';
// Controller rumble, driven by the physics. Short pulses for wall hits and
// touchdowns, a continuous buzz while the body slides. The strong motor
// carries heavy, low thuds and the weak motor the fine texture of a slide.
// The front tyres come through as they would at the rim: a buzz that grows as
// they scrub or spin, and a coarse judder while the brakes hold them locked.
function haptics() {
  let pad = null,
    pulses = [],
    sent = [0, 0],
    sentAt = 0,
    judder = 0,
    seen = 0;
  function actuator() {
    const a = pad?.vibrationActuator;
    return a?.playEffect && (!a.effects || a.effects.includes('dual-rumble')) ? a : null;
  }
  function stop() {
    pulses = [];
    judder = 0;
    if (sent[0] || sent[1]) actuator()?.reset?.()?.catch?.(() => {});
    sent = [0, 0];
  }
  return {
    set pad(p) {
      if (p !== pad && pad) stop();
      pad = p;
    },
    // A pulse fades linearly from its magnitudes to nothing over its length.
    pulse(strong, weak, seconds) {
      const now = performance.now();
      pulses.push({ strong, weak, from: now, until: now + seconds * 1000 });
    },
    // Body slip angle beyond what grip cornering produces, faded in with speed.
    slide(c) {
      if (c.airborne) return 0;
      const angle = abs(wrap(c.yaw - c.course));
      return clamp((angle - 0.07) / 0.3, 0, 1) * clamp((abs(c.speed) - 4) / 10, 0, 1);
    },
    // What the front contact patches are doing. `scrub` is how fast they slide
    // over the ground while the wheels still turn (understeer, wheelspin),
    // from 0.4 m/s to 4 m/s. `lock` is the share of the axle held by the
    // brakes, faded in with the speed it is dragged along at.
    front(c) {
      let scrub = 0,
        lock = 0;
      if (!c.airborne)
        for (const w of c.wheels)
          if (w.front && w.normal) {
            if (w.locked) lock += 0.5 * clamp((w.travel - 1) / 7, 0, 1);
            else scrub += 0.5 * (w.sliding || 0);
          }
      return { scrub: clamp((scrub - 0.4) / 3.6, 0, 1), lock };
    },
    frame(now, slide, live, front) {
      if (!live || !actuator()) return stop();
      pulses = pulses.filter((p) => p.until > now);
      const scrub = front?.scrub ?? 0;
      // A wheel can lock and release between frames: ease the judder in and out.
      judder += ((front?.lock ?? 0) - judder) * clamp((now - seen) / 60, 0, 1);
      seen = now;
      if (judder < 0.02) judder = 0;
      // A locked tyre skips over the surface: the strong motor is chopped at 8 Hz.
      const skip = sin(now * 0.0503) > 0 ? 1 : 0.4;
      let strong = max(0.12 * slide, 0.1 * scrub, judder && (0.3 + 0.5 * judder) * skip),
        weak = max(slide && 0.18 + 0.42 * slide, scrub && 0.14 + 0.46 * scrub, judder && 0.25 * judder);
      for (const p of pulses) {
        const f = (p.until - now) / (p.until - p.from);
        strong = max(strong, p.strong * f);
        weak = max(weak, p.weak * f);
      }
      if (!strong && !weak) return stop();
      // Re-issue before the last effect runs out, or as soon as it changes.
      const changed = abs(strong - sent[0]) > 0.04 || abs(weak - sent[1]) > 0.04;
      if (!changed && now - sentAt < 70) return;
      sent = [strong, weak];
      sentAt = now;
      actuator()
        .playEffect('dual-rumble', { duration: 120, strongMagnitude: strong, weakMagnitude: weak })
        .catch(() => {});
    },
    stop,
  };
}
