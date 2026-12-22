// Rival drivers: each follows the racing line (inside of upcoming bends), drifts the long corners
// and releases for a mini-turbo, dodges hazards, sometimes takes the shortcut, and uses items with
// its own personality. Gentle rubber-banding keeps the pack close without catching a clean driver.
// Pure: returns the same controls a keyboard would give.

import { PERSONALITIES } from './kart-roster.js';
import { trackGap, DRIFT_TIERS } from './kart-physics.js';
import { SEGMENT_LENGTH, SEPARATOR } from './track-builder.js';
import { clamp } from './random.js';

export function createRivalBrain(driverIndex, rng, skillScale = 1) {
  const p = PERSONALITIES[driverIndex];
  return {
    p, skill: p.skill * skillScale, speedScale: p.skill * skillScale,
    goalTier: p.driftSkill > 0.75 ? 3 : 2,
    shortcutLap: -9, takeShortcut: false,
    itemDelay: rng.range(0.4, 1.6), wobble: rng.range(0, 6.28),
    revAt: rng.range(0.15, 1.9),
  };
}

/** Speed multiplier from the gap to the player: a little help behind, a little drag far ahead. */
export function rubberBand(skill, gapToPlayer) {
  const t = clamp(gapToPlayer / 7000, -1, 1);
  return skill * (1 + (t > 0 ? 0.075 : 0.05) * t);
}

function curveAhead(track, seg, from, to) {
  let sum = 0;
  for (let n = from; n < to; n++) sum += track.segments[(seg + n) % track.count].curve;
  return sum / (to - from);
}

export function rivalControls(race, k, rng) {
  const ai = k.ai;
  const track = race.track;
  const st = k.stats;
  const segIndex = Math.floor(k.z / SEGMENT_LENGTH);
  const seg = track.segments[segIndex % track.count];
  const near = curveAhead(track, segIndex, 3, 22);
  const far = curveAhead(track, segIndex, 18, 45);
  const ratio = k.speed / st.maxSpeed;

  // Racing line: hug the inside of the bend coming up, drift wide on the exit.
  let target = clamp(near * 0.16 + far * 0.05, -0.68, 0.68) + ai.p.lineBias + Math.sin(race.time * 0.7 + ai.wobble) * 0.08;

  // Shortcut: decided once per lap, then line up with the opening and run the lane.
  const sc = track.shortcut;
  if (ai.shortcutLap !== k.lap) { ai.shortcutLap = k.lap; ai.takeShortcut = rng.next() < ai.p.shortcutChance; }
  const toStart = (sc.startSeg - segIndex + track.count) % track.count;
  if (ai.takeShortcut) {
    if (toStart < 70 && toStart > 0) target = sc.side * 0.85;
    if (seg.sc) target = seg.sc.phase === 'exit' ? sc.side * 0.6 : sc.side * 1.98;
  }
  if (k.inLane) target = seg.sc && seg.sc.phase === 'exit' ? sc.side * 0.5 : sc.side * 1.98;
  if (seg.sc && seg.sc.phase === 'lane' && !k.inLane) target = clamp(target, -1.0, Math.min(1.0, SEPARATOR - 0.3));

  // Dodge hazards on the line ahead.
  for (const it of race.items) {
    if (it.type === 'lantern') continue;
    const gap = trackGap(k.z, it.z, track.length);
    if (gap > 0 && gap < 2600 && Math.abs(it.x - target) < 0.34) target += it.x > target ? -0.45 : 0.45;
  }
  // Boost pads attract skilled drivers.
  for (let n = 4; n < 30; n++) {
    const s = track.segments[(segIndex + n) % track.count];
    if (s.pad && Math.abs(s.pad.x) < 1.3 && ai.p.driftSkill > 0.6) { target = s.pad.x; break; }
  }

  // Steering: close the gap to the line and cancel the corner's pull.
  const sf = st.steer * Math.min(1, Math.abs(ratio) * 1.7) || 0.01;
  const pullBack = seg.curve * (k.inLane ? 0.3 : 1) * ratio * Math.abs(ratio) * 0.3;
  const wantLat = clamp((target - k.x) * 3, -2.5, 2.5);
  let steer, drift = false;
  const wantDrift = Math.abs(near) > 2.4 && ratio > 0.72 && !k.inLane && ai.p.driftSkill > 0.4;
  if (k.drift) {
    const pull = pullBack * 0.55;
    const s = ((wantLat + pull) / (k.drift * sf) - 0.55) / 0.65;
    steer = k.drift * clamp(s, -1, 1);
    const reached = k.driftTier >= ai.goalTier;
    const bendOver = Math.abs(near) < 1.0 || Math.sign(near) !== k.drift;
    drift = !(bendOver || (reached && Math.abs(near) < 2.2) || k.driftCharge > DRIFT_TIERS[2] + 0.6);
  } else {
    steer = clamp((wantLat + pullBack) / sf, -1, 1);
    if (wantDrift && !k.driftHeld) { drift = true; steer = Math.sign(near); }
    else if (k.driftHeld && k.hop > 0 && wantDrift) { drift = true; steer = Math.sign(near); }
  }

  // Items, by personality.
  let useItem = false, backwards = false;
  if (k.item && k.roulette <= 0 && k.itemHeld > ai.itemDelay) {
    const ahead = nearestKart(race, k, 1), behind = nearestKart(race, k, -1);
    if (k.item === 'orb') {
      if (ahead && ahead.gap < 4500 && Math.abs(ahead.kart.x - k.x) < 0.3) useItem = true;
      else if (behind && behind.gap > -1800 && Math.abs(behind.kart.x - k.x) < 0.3 && ai.p.aggression > 0.45) { useItem = true; backwards = true; }
      else if (k.itemHeld > 9) useItem = true;
    } else if (k.item === 'oil') {
      useItem = (behind && behind.gap > -2400 && Math.abs(behind.kart.x - k.x) < 0.4) || k.itemHeld > 7;
    } else if (k.item === 'espresso') {
      useItem = Math.abs(far) < 1.2 || k.inLane || k.itemHeld > 6;
    } else useItem = true;
  }

  return { throttle: k.stall <= 0 || true, brake: false, steer, drift, useItem, backwards };
}

function nearestKart(race, k, dir) {
  let best = null;
  for (const o of race.karts) {
    if (o === k) continue;
    const gap = trackGap(k.z, o.z, race.track.length);
    if (dir > 0 ? gap > 0 : gap < 0) {
      if (!best || Math.abs(gap) < Math.abs(best.gap)) best = { kart: o, gap };
    }
  }
  return best;
}
