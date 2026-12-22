// Pure fixed-step kart handling: throttle, speed-sensitive steering, corner pull, off-road drag,
// wall bounces, 3-tier drift + mini-turbo, boosts, single spin on hit, and kart-to-kart bumps.
import { physicsStats } from './kart-roster.js';
import { SEGMENT_LENGTH, SEPARATOR, wrapZ } from './track-builder.js';
import { clamp } from './random.js';

export const DT = 1 / 60, KART_HALF = 0.13, KART_LENGTH = 260, SPIN_TIME = 1.0, INVULN_TIME = 1.5;
export const DRIFT_TIERS = [0.6, 1.25, 2.05];
export const MINI_TURBO = [{ time: 0.6, power: 1.2 }, { time: 0.95, power: 1.26 }, { time: 1.4, power: 1.33 }];
export const BOOSTS = { pad: { time: 1.1, power: 1.32 }, draft: { time: 1.0, power: 1.22 }, espresso: { time: 1.9, power: 1.45 }, start: { time: 1.2, power: 1.3 } };
const CENTRIFUGAL = 0.3;
const GROUND_DRAG = { grass: 0.55, stone: 0.68, rock: 0.58, sea: 0.6, tunnel: 0.7 };
const SURFACE_DRAG = { steps: 0.9, planks: 0.95, gravel: 0.86 };
const GROUND_OF = { sea: 'sea', harbour: 'sea', village: 'stone', market: 'stone', rock: 'rock', terrace: 'grass', olive: 'grass', tunnel: 'tunnel' };

export function createKart(id, driverIndex, driver, isPlayer) {
  return {
    id, driverIndex, driver, isPlayer, stats: physicsStats(driver.stats),
    z: 0, x: 0, speed: 0, vx: 0, lap: -1, cp: 7, progress: 0, position: id + 1,
    finished: false, finishTime: 0, lapStart: 0, lapTimes: [],
    steerVis: 0, yaw: 0, hop: 0, drift: 0, driftCharge: 0, driftTier: 0, driftTime: 0,
    boostTime: 0, boostPower: 1, boostKind: '', draft: 0,
    spinTime: 0, spinAngle: 0, invuln: 0, hits: 0, stall: 0,
    item: null, roulette: 0, pendingItem: null, itemHeld: 0,
    inLane: false, offroad: false, wallCooldown: 0, padCooldown: 0, bumpCooldown: 0,
    backTime: 0, wrongWay: false, revHeld: false, revAt: -1, ai: null, wheel: 0,
  };
}

export function applyBoost(k, kind, spec = BOOSTS[kind]) {
  k.boostTime = Math.max(k.boostTime, spec.time);
  k.boostPower = Math.max(k.boostTime > spec.time ? k.boostPower : 1, spec.power);
  k.boostKind = kind;
  k.speed = Math.max(k.speed, k.stats.maxSpeed * 0.92);
}

export function hitKart(k, events, cause) {
  if (k.spinTime > 0 || k.invuln > 0 || k.finished) return false;
  k.spinTime = SPIN_TIME; k.hits++;
  k.drift = 0; k.driftCharge = 0; k.driftTier = 0; k.boostTime = 0; k.boostPower = 1;
  events.push({ type: 'hit', kart: k.id, cause });
  return true;
}

function endDrift(k, events, withTurbo) {
  if (withTurbo && k.driftTier > 0) { applyBoost(k, 'mini', MINI_TURBO[k.driftTier - 1]); events.push({ type: 'miniTurbo', kart: k.id, tier: k.driftTier }); }
  k.drift = 0; k.driftCharge = 0; k.driftTier = 0; k.driftTime = 0;
}

export const driftTierFor = (ch) => (ch >= DRIFT_TIERS[2] ? 3 : ch >= DRIFT_TIERS[1] ? 2 : ch >= DRIFT_TIERS[0] ? 1 : 0);

export function stepKart(k, c, track, events, speedScale = 1) {
  const dt = DT, st = k.stats, seg = track.segAt(k.z);
  k.invuln = Math.max(0, k.invuln - dt); k.wallCooldown -= dt; k.padCooldown -= dt; k.bumpCooldown -= dt;
  if (k.boostTime > 0) { k.boostTime -= dt; if (k.boostTime <= 0) { k.boostPower = 1; k.boostKind = ''; } }
  let throttle = c.throttle, brake = c.brake, steer = clamp(c.steer || 0, -1, 1);
  if (k.spinTime > 0) {
    k.spinTime -= dt; k.spinAngle = (1 - Math.max(0, k.spinTime) / SPIN_TIME) * Math.PI * 2;
    throttle = brake = false; steer = 0;
    if (k.spinTime <= 0) { k.spinTime = 0; k.spinAngle = 0; k.invuln = INVULN_TIME; }
  }
  if (k.stall > 0) { k.stall -= dt; throttle = false; }

  const ax = Math.abs(k.x), side = k.x >= 0 ? 1 : -1, sc = seg.sc && seg.sc.side === side ? seg.sc : null;
  k.inLane = !!(sc && sc.phase === 'lane' && ax > SEPARATOR);
  let surface = 1; k.offroad = false;
  if (k.inLane) surface = SURFACE_DRAG[sc.surface];
  else if (ax > 1.1 && !(sc && sc.phase !== 'lane')) { surface = GROUND_DRAG[GROUND_OF[side < 0 ? seg.sideL : seg.sideR]]; k.offroad = true; }
  const boosting = k.boostTime > 0;
  if (boosting) surface = 1;
  const top = st.maxSpeed * speedScale * surface * (boosting ? k.boostPower : 1) * (k.drift ? 0.985 : 1);

  if (k.spinTime > 0) k.speed *= 1 - 2.4 * dt;
  else if (boosting && k.speed < top) k.speed = Math.min(top, k.speed + 14000 * dt);
  else if (throttle) {
    if (k.speed < top) k.speed = Math.min(top, k.speed + st.accel * (1 - 0.7 * Math.max(0, k.speed) / st.maxSpeed) * dt + (k.speed < 0 ? 9000 * dt : 0));
    else k.speed -= (k.speed - top) * 2.2 * dt;
  } else if (brake) k.speed = k.speed > 0 ? Math.max(0, k.speed - 10000 * dt) : Math.max(-2600, k.speed - 3200 * dt);
  else { k.speed -= Math.sign(k.speed) * Math.min(Math.abs(k.speed), 2400 * dt); if (k.speed > top) k.speed -= (k.speed - top) * 2.2 * dt; }

  const ratio = clamp(k.speed / st.maxSpeed, -1, 1.6);
  if (c.drift && !k.driftHeld && k.spinTime <= 0) { k.hop = 0.2; events.push({ type: 'hop', kart: k.id }); }
  k.driftHeld = !!c.drift;
  if (k.hop > 0) k.hop -= dt;
  if (!k.drift && c.drift && k.hop > 0 && Math.abs(steer) > 0.25 && ratio > 0.42 && k.spinTime <= 0) {
    k.drift = steer > 0 ? 1 : -1; k.driftCharge = 0; k.driftTier = 0; k.driftTime = 0;
    events.push({ type: 'driftStart', kart: k.id, dir: k.drift });
  }
  const speedSteer = st.steer * Math.min(1, Math.abs(ratio) * 1.7) * (k.speed < 0 ? -1 : 1);
  let lateral, pull = 1;
  if (k.drift && (!c.drift || ratio < 0.32 || k.spinTime > 0)) endDrift(k, events, k.spinTime <= 0);
  if (k.drift) {
    const s = steer * k.drift; k.driftTime += dt; k.driftCharge += dt * (0.7 + 0.6 * Math.max(0, s));
    const tier = driftTierFor(k.driftCharge);
    if (tier > k.driftTier) { k.driftTier = tier; events.push({ type: 'tierUp', kart: k.id, tier }); }
    lateral = k.drift * speedSteer * (0.55 + 0.65 * s); pull = 0.55;
  } else lateral = steer * speedSteer;

  const curve = seg.curve * (k.inLane ? 0.3 : 1);
  k.x += lateral * dt - curve * ratio * Math.abs(ratio) * CENTRIFUGAL * pull * dt + k.vx * dt;
  k.vx *= 1 - 6 * dt;

  let maxX = seg.wallR - KART_HALF, minX = -(seg.wallL - KART_HALF);
  if (seg.sc && seg.sc.phase === 'lane') {
    const s = seg.sc.side, wasBeyond = (k.x - lateral * dt) * s > SEPARATOR;
    if (s > 0) { if (wasBeyond) minX = SEPARATOR + KART_HALF; else maxX = SEPARATOR - KART_HALF; }
    else { if (wasBeyond) maxX = -(SEPARATOR + KART_HALF); else minX = -(SEPARATOR - KART_HALF); }
  }
  if (k.x > maxX) { k.x = maxX; bumpWall(k, -1, events); }
  else if (k.x < minX) { k.x = minX; bumpWall(k, 1, events); }

  if (seg.pad && Math.abs(k.x - seg.pad.x) < seg.pad.w + KART_HALF * 0.5 && k.padCooldown <= 0 && k.spinTime <= 0) {
    applyBoost(k, 'pad'); k.padCooldown = 0.4; events.push({ type: 'boostPad', kart: k.id });
  }
  const lean = k.drift ? k.drift * 0.7 + steer * 0.3 : steer;
  k.steerVis += (lean - k.steerVis) * Math.min(1, dt * 10);
  k.yaw = k.drift ? k.drift * 0.38 + steer * 0.06 : k.steerVis * 0.12;
  k.wheel = (k.wheel + k.speed * dt * 0.01) % 1000;
  k.backTime = k.speed < -300 ? k.backTime + dt : 0; k.wrongWay = k.backTime > 0.6;
  const dz = k.speed * dt * (k.inLane ? track.shortcut.gain : 1);
  k.z = wrapZ(k.z + dz, track.length);
  return dz;
}

function bumpWall(k, dir, events) {
  k.vx = dir * 0.9;
  if (k.wallCooldown > 0) { k.speed = Math.min(k.speed, k.stats.maxSpeed * 0.9); return; }
  k.wallCooldown = 0.3; k.speed *= 0.72;
  if (k.drift) { k.drift = 0; k.driftCharge = 0; k.driftTier = 0; }
  events.push({ type: 'wall', kart: k.id, dir });
}

export function trackGap(a, b, L) { let d = b - a; if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; }

export function resolveKartContacts(karts, track, events) {
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j], dz = trackGap(a.z, b.z, track.length), dx = b.x - a.x;
    if (Math.abs(dz) > KART_LENGTH * 0.85 || Math.abs(dx) > KART_HALF * 1.9) continue;
    const ov = KART_HALF * 1.9 - Math.abs(dx), dir = dx >= 0 ? 1 : -1, wa = a.stats.weight, wb = b.stats.weight;
    a.x -= dir * ov * (wb / (wa + wb)); b.x += dir * ov * (wa / (wa + wb));
    a.vx -= dir * 0.8 * (wb / wa); b.vx += dir * 0.8 * (wa / wb);
    const [rear, front] = dz > 0 ? [a, b] : [b, a];
    if (rear.speed > front.speed) rear.speed = front.speed * 0.97 + (rear.speed - front.speed) * 0.2;
    if (a.boostKind === 'espresso' && a.boostTime > 0) hitKart(b, events, 'ram');
    if (b.boostKind === 'espresso' && b.boostTime > 0) hitKart(a, events, 'ram');
    if (a.bumpCooldown <= 0 || b.bumpCooldown <= 0) { events.push({ type: 'bump', kart: a.id, other: b.id }); a.bumpCooldown = b.bumpCooldown = 0.4; }
  }
}

export const segmentIndexOf = (z) => Math.floor(z / SEGMENT_LENGTH);
