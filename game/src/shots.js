// Staged screenshot states (?shot=race|grid|item|finish|podium|title|select, &seed=N&track=N).
import { createRace, stepRace, updateStandings } from './race-state.js';
import { applyBoost, hitKart, DT } from './kart-physics.js';
import { createChaseCamera, updateChaseCamera } from './track-projection.js';
import { createEffects, updateEffects, addBanner } from './particles-effects.js';
import { SEGMENT_LENGTH, wrapZ } from './track-builder.js';
import { createCup, recordCupRace } from './grand-prix.js';

export function parseShotQuery(search) {
  const p = new URLSearchParams(search || ''), shot = p.get('shot');
  if (!shot) return null;
  return { shot, seed: Math.max(1, parseInt(p.get('seed') || '7', 10) || 7), track: Math.min(2, Math.max(0, parseInt(p.get('track') || '0', 10) || 0)) };
}

function runTicks(race, fx, n, ctrl = null) {
  for (let i = 0; i < n; i++) { stepRace(race, ctrl); updateEffects(fx, race, DT); race.events.length = 0; }
}

function clearSpin(race) {
  for (const k of race.karts) { k.spinTime = 0; k.spinAngle = 0; k.invuln = 0; k.boostTime = 0; k.boostPower = 1; k.boostKind = ''; }
}

export function buildStagedShot(q, tracks) {
  const track = tracks[q.track] || tracks[0], seed = q.seed, L = track.length;

  if (q.shot === 'title' || q.shot === 'select') {
    const race = createRace({ track, playerDriver: 0, seed, allAi: true }), fx = createEffects(seed);
    runTicks(race, fx, 480);
    const cam = createChaseCamera(), focus = race.karts[q.shot === 'title' ? 0 : 5];
    updateChaseCamera(cam, focus, track, DT, true);
    return { screen: q.shot === 'title' ? 'title' : 'kart', race, cam, fx, focus, ui: { mode: 'gp', modeIdx: 0, trackIdx: 0, driverIdx: 0 } };
  }

  if (q.shot === 'grid') {
    const race = createRace({ track, playerDriver: 0, seed, order: [1, 2, 3, 4, 5, 0] }), fx = createEffects(seed);
    runTicks(race, fx, Math.round(2.2 / DT), { throttle: true, brake: false, steer: 0, drift: false, useItem: false });
    const focus = race.player, cam = createChaseCamera();
    updateChaseCamera(cam, focus, track, DT, true);
    cam.x = 20; cam.y += 95; cam.horizon = 326;
    return { screen: 'race', race, cam, fx, focus };
  }

  if (q.shot === 'race') {
    const race = createRace({ track, playerDriver: 0, seed, order: [1, 2, 3, 4, 5, 0] }), fx = createEffects(seed);
    const focus = race.player;
    runTicks(race, fx, 360, { throttle: true, brake: false, steer: 0, drift: false, useItem: false });
    clearSpin(race);
    const baseZ = 201 * SEGMENT_LENGTH;
    race.time = 46.84;
    focus.z = baseZ; focus.x = -0.3; focus.lap = 1; focus.cp = 1;
    focus.speed = focus.stats.maxSpeed * 1.05; focus.item = 'lantern'; focus.roulette = 0;
    const rivals = race.karts.filter((k) => k !== focus);
    [[1650, -0.36], [2450, 0.34], [3300, -0.18], [-1250, -0.3], [-1900, 0.3]].forEach(([dz, x], i) => {
      const r = rivals[i]; r.z = wrapZ(baseZ + dz, L); r.x = x; r.lap = 1; r.cp = 1;
      r.speed = r.stats.maxSpeed * 0.96; r.drift = 1; r.driftCharge = 1.4; r.driftTier = 2; r.steerVis = 0.65;
    });
    for (const b of race.boxes) b.respawn = 0;
    focus.drift = 1; focus.driftCharge = 1.95; focus.driftTier = 2; focus.driftHeld = true;
    for (let i = 0; i < 24; i++) {
      stepRace(race, { throttle: true, brake: false, steer: focus.x > 0.14 ? -0.85 : 0.72, drift: true, useItem: false });
      updateEffects(fx, race, DT); race.events.length = 0;
    }
    focus.driftTier = 3; focus.x = Math.min(0.2, Math.max(-0.22, focus.x));
    updateStandings(race);
    const cam = createChaseCamera(); updateChaseCamera(cam, focus, track, DT, true); cam.roll = -0.05;
    return { screen: 'race', race, cam, fx, focus };
  }

  if (q.shot === 'item') {
    const race = createRace({ track, playerDriver: 0, seed, order: [1, 2, 3, 4, 5, 0] }), fx = createEffects(seed);
    const focus = race.player;
    runTicks(race, fx, 300, { throttle: true, brake: false, steer: 0, drift: false, useItem: false });
    clearSpin(race);
    const baseZ = (q.track === 1 ? 915 : q.track === 2 ? 1280 : 882) * SEGMENT_LENGTH;
    race.time = 58.42;
    focus.z = baseZ; focus.x = -0.28; focus.lap = 1; focus.cp = 3;
    focus.speed = focus.stats.maxSpeed * 1.24; focus.item = 'orb'; focus.roulette = 0;
    applyBoost(focus, 'espresso');
    const rivals = race.karts.filter((k) => k !== focus);
    [[900, 0.52, true], [2020, 0.08, false], [3080, -0.32, false], [-1400, 0.3, false], [-2100, -0.2, false]].forEach(([dz, x, sp], i) => {
      const r = rivals[i]; r.z = wrapZ(baseZ + dz, L); r.x = x; r.lap = 1; r.cp = 3; r.speed = r.stats.maxSpeed * 0.9;
      if (sp) hitKart(r, race.events, 'orb');
    });
    race.items = [
      { type: 'lantern', z: wrapZ(baseZ + 1220, L), x: 0.02, vx: 0, speed: 15500, ttl: 5, owner: focus.id, grace: 0.5, target: rivals[1].id, spin: 0.9 },
      { type: 'oil', z: wrapZ(baseZ + 1060, L), x: -0.62, vx: 0, speed: 0, ttl: 20, owner: rivals[0].id, grace: 0.5, spin: 0 },
      { type: 'orb', z: wrapZ(baseZ + 2450, L), x: -0.24, vx: 0.35, speed: 15000, ttl: 4, owner: rivals[2].id, grace: 0.5, spin: 0.4 },
    ];
    runTicks(race, fx, 6, { throttle: true, brake: false, steer: 0.05, drift: false, useItem: false });
    rivals[0].spinTime = 0.56; rivals[0].spinAngle = 2.75;
    updateStandings(race);
    const cam = createChaseCamera(); updateChaseCamera(cam, focus, track, DT, true);
    return { screen: 'race', race, cam, fx, focus };
  }

  if (q.shot === 'finish') {
    const race = createRace({ track, playerDriver: 0, seed, order: [0, 1, 2, 3, 4, 5] }), fx = createEffects(seed);
    const focus = race.player;
    runTicks(race, fx, 300, { throttle: true, brake: false, steer: 0, drift: false, useItem: false });
    clearSpin(race);
    const lineZ = L - 15 * SEGMENT_LENGTH;
    race.time = 94.62;
    focus.lap = 2; focus.cp = 7; focus.z = lineZ; focus.x = -0.18;
    focus.lapTimes = [32.14, 31.32]; focus.lapStart = 63.46;
    focus.speed = focus.stats.maxSpeed * 1.24; focus.item = null;
    applyBoost(focus, 'pad');
    const rivals = race.karts.filter((k) => k !== focus);
    [[-140, 0.54], [-1150, -0.4], [-1600, 0.28], [-2100, -0.24], [-2600, 0.14]].forEach(([dz, x], i) => {
      const r = rivals[i]; r.lap = 2; r.cp = 7; r.z = wrapZ(lineZ + dz, L); r.x = x; r.speed = r.stats.maxSpeed * 0.96;
    });
    runTicks(race, fx, 6, { throttle: true, brake: false, steer: 0, drift: false, useItem: false });
    addBanner(fx, '1ST — FINISH!', '#ffe03a', 2.5);
    updateStandings(race);
    const cam = createChaseCamera(); updateChaseCamera(cam, focus, track, DT, true);
    return { screen: 'race', race, cam, fx, focus };
  }

  const race = createRace({ track, playerDriver: 0, seed, allAi: true, order: [0, 1, 2, 3, 4, 5] }), fx = createEffects(seed);
  while (race.phase !== 'done' && race.time < 220) { stepRace(race, null); race.events.length = 0; }
  const focus = race.karts.find((k) => k.driverIndex === 0);
  focus.isPlayer = true; race.player = focus;
  if (race.results) {
    const mine = race.results.find((r) => r.driver === 0);
    if (mine) { mine.isPlayer = true; mine.time = Math.min(...race.results.map((r) => r.time)) - 0.84; race.results.sort((a, b) => a.time - b.time); }
  }
  const cup = createCup(0); recordCupRace(cup, race.results || []);
  const cam = createChaseCamera(); updateChaseCamera(cam, focus, track, DT, true);
  return { screen: 'results', race, cup, cam, fx, focus, ui: { resultIdx: 0 } };
}
