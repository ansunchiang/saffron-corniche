// Pure race rules: starting grid, countdown + boost start, ordered checkpoints, slipstream, standings & finish.
import { createKart, stepKart, resolveKartContacts, applyBoost, trackGap, DT, KART_HALF } from './kart-physics.js';
import { collectItemBoxes, stepItems, useItem } from './items-powerups.js';
import { createRivalBrain, rivalControls, rubberBand } from './rival-ai.js';
import { DRIVERS } from './kart-roster.js';
import { SEGMENT_LENGTH, CHECKPOINTS } from './track-builder.js';
import { createRng } from './random.js';
import { LAPS } from './track-data.js';

export const COUNTDOWN = 4.0, RESULTS_DELAY = 5.0;

export function gridSlot(n, track) {
  const row = Math.floor(n / 2), col = n % 2;
  return { z: track.length - SEGMENT_LENGTH * (3 + row * 4.5 + col * 2.2), x: col ? 0.42 : -0.42 };
}

export function createRace({ track, playerDriver = 0, seed = 1, laps = LAPS, order = null, allAi = false, mode = 'single' }) {
  const rng = createRng(seed), field = order || defaultGrid(playerDriver, rng);
  const karts = field.map((d, slot) => {
    const k = createKart(slot, d, DRIVERS[d], !allAi && d === playerDriver), g = gridSlot(slot, track);
    k.z = g.z; k.x = g.x; k.ai = createRivalBrain(d, rng, 1);
    return k;
  });
  const race = {
    track, karts, laps, mode, seed, rng, time: 0, phase: 'countdown', countdown: COUNTDOWN, afterFinish: 0,
    items: [], boxes: track.itemBoxes.map((b) => ({ ...b, respawn: 0 })), events: [], finishOrder: [],
    player: karts.find((k) => k.isPlayer) || null, allAi,
  };
  updateStandings(race);
  return race;
}

function defaultGrid(pd, rng) {
  const o = [0, 1, 2, 3, 4, 5].filter((d) => d !== pd);
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return [...o, pd];
}

export function crossCheckpoints(k, prevZ, dz, track, time, laps = LAPS) {
  const L = track.length, step = L / CHECKPOINTS;
  let crossed = null;
  if (dz > 0) {
    const nextK = (k.cp + 1) % CHECKPOINTS, cpZ = nextK * step, end = prevZ + dz;
    if (nextK === 0 ? end >= L : prevZ < cpZ && end >= cpZ) {
      if (nextK === 0) {
        k.lap++; k.cp = 0; crossed = 'lap';
        if (k.lap >= 1) { k.lapTimes.push(time - k.lapStart); k.lapStart = time; }
        if (k.lap >= laps && !k.finished) { k.finished = true; k.finishTime = time; crossed = 'finish'; }
      } else { k.cp = nextK; crossed = 'checkpoint'; }
    }
  } else if (dz < 0) {
    const cpZ = k.cp * step, end = prevZ + dz;
    if ((k.cp === 0 ? end < 0 : prevZ >= cpZ && end < cpZ) && !k.finished) {
      if (k.cp === 0) { k.lap--; k.cp = CHECKPOINTS - 1; if (k.lapTimes.length > Math.max(0, k.lap)) k.lapStart -= k.lapTimes.pop(); }
      else k.cp--;
      crossed = 'back';
    }
  }
  k.progress = k.lap * L + k.z;
  return crossed;
}

export function updateStandings(race) {
  const L = race.track.length;
  for (const k of race.karts) k.progress = k.lap * L + k.z;
  const sorted = [...race.karts].sort((a, b) => a.finished && b.finished ? a.finishTime - b.finishTime : a.finished !== b.finished ? (a.finished ? -1 : 1) : b.progress - a.progress);
  sorted.forEach((k, i) => { k.position = i + 1; });
  race.standings = sorted;
  return sorted;
}

function updateSlipstream(race) {
  const L = race.track.length;
  for (const k of race.karts) {
    let draft = false;
    if (k.speed > k.stats.maxSpeed * 0.6 && k.boostTime <= 0) {
      for (const o of race.karts) {
        if (o === k) continue;
        const gap = trackGap(k.z, o.z, L);
        if (gap > 250 && gap < 1500 && Math.abs(o.x - k.x) < 0.3) { draft = true; break; }
      }
    }
    if (draft) { k.draft += DT / 1.5; if (k.draft >= 1) { k.draft = 0; applyBoost(k, 'draft'); race.events.push({ type: 'draft', kart: k.id }); } }
    else k.draft = Math.max(0, k.draft - DT * 0.8);
  }
}

export function stepRace(race, playerControls) {
  const idle = { throttle: false, brake: false, steer: 0, drift: false, useItem: false };
  if (race.phase === 'countdown') {
    const before = race.countdown; race.countdown -= DT;
    for (const k of race.karts) {
      const c = k.isPlayer ? playerControls || idle : { throttle: race.countdown < k.ai.revAt };
      if (c.throttle && !k.revHeld) { k.revHeld = true; k.revAt = race.countdown; }
      if (!c.throttle) { k.revHeld = false; k.revAt = -1; }
    }
    for (const n of [3, 2, 1]) if (before > n && race.countdown <= n) race.events.push({ type: 'countdown', n });
    if (race.countdown <= 0) {
      race.phase = 'racing'; race.events.push({ type: 'countdown', n: 0 });
      for (const k of race.karts) {
        k.lapStart = 0;
        if (k.revHeld && k.revAt <= 0.55) { applyBoost(k, 'start'); race.events.push({ type: 'startBoost', kart: k.id }); }
        else if (k.revHeld && k.revAt > 1.6) { k.stall = 0.7; race.events.push({ type: 'stall', kart: k.id }); }
      }
    }
    return;
  }
  if (race.phase === 'done') return;
  race.time += DT;
  const player = race.player;
  for (const k of race.karts) {
    const c = (!k.isPlayer || k.finished) ? rivalControls(race, k, race.rng) : playerControls || idle;
    const scale = !k.isPlayer ? (player && !race.allAi ? rubberBand(k.ai.skill, player.progress - k.progress) : k.ai.skill) : 1;
    k.ai.speedScale = scale;
    const prevZ = k.z, dz = stepKart(k, c, race.track, race.events, scale);
    const crossed = crossCheckpoints(k, prevZ, dz, race.track, race.time, race.laps);
    if (crossed === 'lap' && k.lap >= 1) race.events.push({ type: 'lap', kart: k.id, lap: k.lap });
    if (crossed === 'finish') { race.finishOrder.push(k.id); race.events.push({ type: 'finish', kart: k.id, place: race.finishOrder.length }); }
    if (c.useItem && k.item) useItem(race, k, !!c.backwards);
  }
  resolveKartContacts(race.karts, race.track, race.events);
  updateSlipstream(race); collectItemBoxes(race); stepItems(race); updateStandings(race);
  const all = race.karts.every((k) => k.finished);
  if (player && player.finished) race.afterFinish += DT;
  if (all || (player && player.finished && race.afterFinish > RESULTS_DELAY) || (!player && race.karts.some((k) => k.finished) && race.time > 600)) {
    race.phase = 'done'; race.results = raceResults(race);
  }
}

export function raceResults(race) {
  const total = race.laps * race.track.length;
  return updateStandings(race).map((k) => {
    const time = k.finished ? k.finishTime : race.time + Math.max(0, total - k.progress) / (k.stats.maxSpeed * 0.9);
    return { id: k.id, driver: k.driverIndex, name: k.driver.name, time, finished: k.finished, isPlayer: k.isPlayer, lapTimes: k.lapTimes.slice(), best: k.lapTimes.length ? Math.min(...k.lapTimes) : 0 };
  }).sort((a, b) => a.time - b.time);
}

export { KART_HALF };
