// Boot, fixed-step 60 Hz game loop, screen state machine (Title -> Track/Kart Select -> Race ->
// Pause -> Results / Grand Prix cup progression) and staged screenshot mode.

import { TRACKS } from './track-data.js';
import { buildTrack } from './track-builder.js';
import { createRace, stepRace } from './race-state.js';
import { DT } from './kart-physics.js';
import { createCup, recordCupRace, cupFinished, cupGridOrder } from './grand-prix.js';
import { createChaseCamera, updateChaseCamera, W, H } from './track-projection.js';
import { createEffects, updateEffects } from './particles-effects.js';
import { renderRaceWorld } from './race-render.js';
import { drawHud } from './hud-minimap.js';
import { drawTitleScreen, drawTrackSelect, drawKartSelect, drawPauseOverlay, drawResultsScreen } from './menus-screens.js';
import { createInput } from './input-controls.js';
import { createAudio } from './audio-synth.js';
import { parseShotQuery, buildStagedShot } from './shots.js';

const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

const tracks = TRACKS.map((d) => buildTrack(d));
const audio = createAudio();
const input = createInput(canvas, () => audio.unlock());
const ui = { screen: 'title', mode: 'gp', modeIdx: 0, trackIdx: 0, driverIdx: 0, pauseIdx: 0, resultIdx: 0, buttons: [] };

let race = null, cam = createChaseCamera(), fx = createEffects(1), cup = null, focus = null;
let clock = 0, accum = 0, lastFrame = 0, shotFrozen = false;

function startDemo() {
  race = createRace({ track: tracks[0], playerDriver: 0, seed: 11, allAi: true });
  fx = createEffects(11); focus = race.karts[0]; cam = createChaseCamera();
  for (let i = 0; i < 300; i++) { stepRace(race, null); race.events.length = 0; }
  updateChaseCamera(cam, focus, race.track, DT, true);
  audio.setMusic(3);
}

function startRace(ti, mode, di, cupObj = null) {
  const track = tracks[ti], seed = 101 + ti * 37 + di * 13 + (cupObj ? cupObj.round * 7 : 0);
  const order = mode === 'timetrial' ? [di] : (cupObj && cupObj.round > 0 ? cupGridOrder(cupObj) : null);
  race = createRace({ track, playerDriver: di, seed, mode, order });
  fx = createEffects(seed); focus = race.player || race.karts[0]; cam = createChaseCamera();
  updateChaseCamera(cam, focus, track, DT, true);
  ui.screen = 'race'; ui.pauseIdx = 0; ui.resultIdx = 0;
  audio.setMusic(track.def.music);
}

function startMode(i) {
  ui.modeIdx = i; ui.mode = ['gp', 'single', 'timetrial'][i]; cup = null;
  if (ui.mode === 'gp') { ui.trackIdx = 0; ui.screen = 'kart'; } else ui.screen = 'track';
  audio.uiBlip(true);
}

function launchRace() {
  if (ui.mode === 'gp') { cup = createCup(ui.driverIdx); startRace(0, 'gp', ui.driverIdx, cup); }
  else startRace(ui.trackIdx, ui.mode, ui.driverIdx, null);
  audio.uiBlip(true);
}

function hitBtn(pt) {
  return pt && ui.buttons.find((b) => pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h);
}

function handleMenus() {
  const click = hitBtn(input.consumeClick());
  if (input.wasPressed('m')) { audio.toggleMute(); audio.uiBlip(); }

  if (ui.screen === 'title') {
    if (input.wasPressed('ArrowUp', 'w')) { ui.modeIdx = (ui.modeIdx + 2) % 3; audio.uiBlip(); }
    if (input.wasPressed('ArrowDown', 's')) { ui.modeIdx = (ui.modeIdx + 1) % 3; audio.uiBlip(); }
    if (input.wasPressed('Enter', 'Space')) startMode(ui.modeIdx);
    if (click && click.action === 'mode') startMode(click.index);
  } else if (ui.screen === 'track') {
    if (input.wasPressed('ArrowLeft', 'a')) { ui.trackIdx = (ui.trackIdx + 2) % 3; audio.uiBlip(); }
    if (input.wasPressed('ArrowRight', 'd')) { ui.trackIdx = (ui.trackIdx + 1) % 3; audio.uiBlip(); }
    if (input.wasPressed('Escape', 'Backspace')) { ui.screen = 'title'; audio.uiBlip(); }
    if (input.wasPressed('Enter', 'Space')) { ui.screen = 'kart'; audio.uiBlip(true); }
    if (click) {
      if (click.action === 'track') { ui.trackIdx = click.index; ui.screen = 'kart'; audio.uiBlip(true); }
      else if (click.action === 'back') { ui.screen = 'title'; audio.uiBlip(); }
      else if (click.action === 'confirm') { ui.screen = 'kart'; audio.uiBlip(true); }
    }
  } else if (ui.screen === 'kart') {
    if (input.wasPressed('ArrowLeft', 'a')) { ui.driverIdx = (ui.driverIdx + 5) % 6; audio.uiBlip(); }
    if (input.wasPressed('ArrowRight', 'd')) { ui.driverIdx = (ui.driverIdx + 1) % 6; audio.uiBlip(); }
    if (input.wasPressed('ArrowUp', 'w', 'ArrowDown', 's')) { ui.driverIdx = (ui.driverIdx + 3) % 6; audio.uiBlip(); }
    if (input.wasPressed('Escape', 'Backspace')) { ui.screen = ui.mode === 'gp' ? 'title' : 'track'; audio.uiBlip(); }
    if (input.wasPressed('Enter', 'Space')) launchRace();
    if (click) {
      if (click.action === 'driver') { if (ui.driverIdx === click.index) launchRace(); else { ui.driverIdx = click.index; audio.uiBlip(); } }
      else if (click.action === 'back') { ui.screen = ui.mode === 'gp' ? 'title' : 'track'; audio.uiBlip(); }
      else if (click.action === 'confirm') launchRace();
    }
  } else if (ui.screen === 'race') {
    if (input.wasPressed('Escape')) { ui.screen = 'pause'; ui.pauseIdx = 0; audio.uiBlip(); }
    else if (input.wasPressed('r')) startRace(cup ? cup.round : ui.trackIdx, ui.mode, ui.driverIdx, cup);
  } else if (ui.screen === 'pause') {
    if (input.wasPressed('Escape')) { ui.screen = 'race'; audio.uiBlip(); }
    if (input.wasPressed('ArrowUp', 'w')) { ui.pauseIdx = (ui.pauseIdx + 3) % 4; audio.uiBlip(); }
    if (input.wasPressed('ArrowDown', 's')) { ui.pauseIdx = (ui.pauseIdx + 1) % 4; audio.uiBlip(); }
    const act = click ? click.action : input.wasPressed('Enter', 'Space') ? ['resume', 'restart', 'mute', 'menu'][ui.pauseIdx] : null;
    if (act === 'resume') ui.screen = 'race';
    else if (act === 'restart') startRace(cup ? cup.round : ui.trackIdx, ui.mode, ui.driverIdx, cup);
    else if (act === 'mute') audio.toggleMute();
    else if (act === 'menu') { cup = null; ui.screen = 'title'; startDemo(); }
    if (act) audio.uiBlip(true);
  } else if (ui.screen === 'results') {
    const acts = cup && !cupFinished(cup) ? ['nextGp', 'menu'] : ['again', 'tracks', 'menu'];
    if (input.wasPressed('ArrowLeft', 'a')) { ui.resultIdx = (ui.resultIdx + acts.length - 1) % acts.length; audio.uiBlip(); }
    if (input.wasPressed('ArrowRight', 'd')) { ui.resultIdx = (ui.resultIdx + 1) % acts.length; audio.uiBlip(); }
    const act = click ? click.action : input.wasPressed('Enter', 'Space') ? acts[ui.resultIdx % acts.length] : null;
    if (act === 'nextGp') startRace(cup.round, 'gp', ui.driverIdx, cup);
    else if (act === 'again') { if (ui.mode === 'gp') { cup = createCup(ui.driverIdx); startRace(0, 'gp', ui.driverIdx, cup); } else startRace(ui.trackIdx, ui.mode, ui.driverIdx, null); }
    else if (act === 'tracks') { cup = null; ui.mode = 'single'; ui.screen = 'track'; startDemo(); }
    else if (act === 'menu') { cup = null; ui.screen = 'title'; startDemo(); }
    if (act) audio.uiBlip(true);
  }
}

function tick() {
  handleMenus(); clock += DT;
  if (ui.screen === 'race') {
    stepRace(race, input.driving());
    for (const e of race.events) if (focus && e.kart === focus.id && (e.type === 'hit' || e.type === 'wall' || e.type === 'bump')) cam.shake = Math.max(cam.shake, e.type === 'hit' ? 1 : 0.45);
    audio.handleEvents(race.events, focus ? focus.id : -1);
    updateEffects(fx, race, DT); race.events.length = 0;
    updateChaseCamera(cam, focus, race.track, DT);
    if (race.phase === 'done') { if (cup) recordCupRace(cup, race.results || []); ui.screen = 'results'; ui.resultIdx = 0; }
  } else if ((ui.screen === 'title' || ui.screen === 'track' || ui.screen === 'kart') && race) {
    stepRace(race, null); if (race.phase === 'done') startDemo();
    updateEffects(fx, race, DT); race.events.length = 0;
    updateChaseCamera(cam, focus, race.track, DT);
  }
  audio.update(DT, race, focus, ui.screen);
  input.clearPressed();
}

function render() {
  renderRaceWorld(ctx, race, cam, fx, clock);
  ui.buttons = [];
  if (ui.screen === 'race') drawHud(ctx, race, focus, fx, clock, audio.isMuted(), cup);
  else if (ui.screen === 'pause') { drawHud(ctx, race, focus, fx, clock, audio.isMuted(), cup); ui.buttons = drawPauseOverlay(ctx, ui, audio.isMuted()); }
  else if (ui.screen === 'title') ui.buttons = drawTitleScreen(ctx, ui, clock);
  else if (ui.screen === 'track') ui.buttons = drawTrackSelect(ctx, ui, tracks);
  else if (ui.screen === 'kart') ui.buttons = drawKartSelect(ctx, ui, clock);
  else if (ui.screen === 'results') ui.buttons = drawResultsScreen(ctx, race, cup, ui, clock);
}

function loop(now) {
  if (!lastFrame) lastFrame = now;
  const dt = Math.min(0.1, (now - lastFrame) / 1000); lastFrame = now;
  if (!shotFrozen) { accum += dt; while (accum >= DT) { tick(); accum -= DT; } }
  render(); requestAnimationFrame(loop);
}

window.__game = {
  state: () => ({
    screen: ui.screen, mode: ui.mode, track: race ? race.track.id : null, phase: race ? race.phase : null,
    time: race ? race.time : 0, muted: audio.isMuted(), cupRound: cup ? cup.round : null,
    player: focus ? { lap: focus.lap, cp: focus.cp, pos: focus.position, speed: Math.round(focus.speed), drift: focus.drift, driftTier: focus.driftTier, boostTime: focus.boostTime, item: focus.item, spinTime: focus.spinTime, hits: focus.hits, finished: focus.finished, x: focus.x, z: focus.z } : null,
    resultsCount: race && race.results ? race.results.length : 0,
  }),
  stepFast(ticks, ctrl = null) {
    for (let i = 0; i < ticks && ui.screen === 'race' && race && race.phase !== 'done'; i++) {
      stepRace(race, ctrl); updateEffects(fx, race, DT); race.events.length = 0;
      updateChaseCamera(cam, focus, race.track, DT);
      if (race.phase === 'done') { if (cup) recordCupRace(cup, race.results || []); ui.screen = 'results'; ui.resultIdx = 0; }
    }
    render();
  },
};

const sq = parseShotQuery(window.location.search);
if (sq) {
  const s = buildStagedShot(sq, tracks);
  race = s.race; cam = s.cam; fx = s.fx; focus = s.focus; cup = s.cup || null; ui.screen = s.screen;
  if (s.ui) Object.assign(ui, s.ui);
  clock = 4.2; shotFrozen = true; render();
  requestAnimationFrame(() => { render(); window.__shotReady = true; });
} else { startDemo(); requestAnimationFrame(loop); }
