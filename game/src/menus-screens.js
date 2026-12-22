// Menus and overlay screens: Title (mode select + controls card), Track Select (drawn 2D
// circuit maps), Kart Select (6 drivers with kart previews & stat bars), Pause, and Podium/Results.

import { TRACKS } from './track-data.js';
import { DRIVERS } from './kart-roster.js';
import { cupStandings, cupFinished, pointsForPlace } from './grand-prix.js';
import { getKartSprite } from './kart-sprites.js';
import { drawCircuitOutline, formatTime } from './hud-minimap.js';
import { W, H } from './track-projection.js';

const MODES = [
  { id: 'gp', label: 'GRAND PRIX', sub: '3-Race Coastal Cup' },
  { id: 'single', label: 'SINGLE RACE', sub: 'Pick Any Track' },
  { id: 'timetrial', label: 'TIME TRIAL', sub: 'Solo Best Laps' },
];
const ORD = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH'];

function card(ctx, x, y, w, h, sel = false, bg = 'rgba(22,16,34,0.85)') {
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = sel ? '#ffe03a' : 'rgba(255,214,130,0.45)'; ctx.lineWidth = sel ? 4 : 2; ctx.stroke();
}

function txt(ctx, s, x, y, font, col, align = 'center') {
  ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function btn(ctx, list, x, y, w, h, label, action, sel = false, bg = 'rgba(24,18,38,0.9)', col = '#fff8e2', extra = {}) {
  card(ctx, x, y, w, h, sel, bg);
  txt(ctx, label, x + w / 2, y + h / 2, '900 22px system-ui, sans-serif', col);
  list.push({ x, y, w, h, action, ...extra });
}

export function drawTitleScreen(ctx, ui, time) {
  const vg = ctx.createLinearGradient(0, 0, 0, H);
  vg.addColorStop(0, 'rgba(26,14,38,0.52)'); vg.addColorStop(0.45, 'rgba(26,14,38,0.22)'); vg.addColorStop(1, 'rgba(20,12,30,0.74)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

  // Title emblem
  const cy = 138;
  const grd = ctx.createLinearGradient(W / 2 - 340, 0, W / 2 + 340, 0);
  grd.addColorStop(0, 'rgba(217,69,43,0)'); grd.addColorStop(0.2, 'rgba(217,69,43,0.92)');
  grd.addColorStop(0.8, 'rgba(217,69,43,0.92)'); grd.addColorStop(1, 'rgba(217,69,43,0)');
  ctx.fillStyle = grd; ctx.fillRect(W / 2 - 340, cy + 44, 680, 36);
  ctx.font = '900 84px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#2a1218'; ctx.lineWidth = 14; ctx.strokeText('SAFFRON CORNICHE', W / 2, cy - 4);
  const tg = ctx.createLinearGradient(0, cy - 48, 0, cy + 36);
  tg.addColorStop(0, '#fff7cc'); tg.addColorStop(0.5, '#ffc933'); tg.addColorStop(1, '#f06a2b');
  ctx.fillStyle = tg; ctx.fillText('SAFFRON CORNICHE', W / 2, cy - 4);
  txt(ctx, 'GOLDEN-HOUR COASTAL KART GRAND PRIX', W / 2, cy + 62 + Math.sin(time * 2), '800 21px system-ui, sans-serif', '#fff8e2');

  const buttons = [];
  MODES.forEach((m, i) => {
    const by = 290 + i * 108, sel = ui.modeIdx === i;
    card(ctx, 96, by, 380, 86, sel, sel ? 'rgba(240,120,38,0.92)' : 'rgba(24,18,36,0.85)');
    txt(ctx, m.label, 124, by + 33, '900 30px system-ui, sans-serif', sel ? '#1d0d12' : '#fff8e2', 'left');
    txt(ctx, m.sub, 124, by + 63, '700 19px system-ui, sans-serif', sel ? '#3d160c' : '#ffd59a', 'left');
    if (sel) txt(ctx, '▶', 452, by + 44, '900 28px system-ui, sans-serif', '#1d0d12', 'right');
    buttons.push({ x: 96, y: by, w: 380, h: 86, action: 'mode', index: i });
  });

  // Controls card
  const cx = 540, cy2 = 290;
  card(ctx, cx, cy2, 644, 302, false, 'rgba(22,16,34,0.88)');
  txt(ctx, 'CONTROLS & DRIVING TIPS', cx + 28, cy2 + 38, '900 24px system-ui, sans-serif', '#ffe03a', 'left');
  [
    ['W / UP', 'Accelerate (hold on "1" for Start Boost)'],
    ['A D / LEFT RIGHT', 'Steer into bends'],
    ['S / DOWN', 'Brake / Reverse (hold + Item to throw back)'],
    ['SPACE / SHIFT', 'Hop & Drift (Blue → Orange → Purple Turbo)'],
    ['E / X / CTRL', 'Use Held Item'],
    ['ESC · R · M', 'Pause · Restart · Mute Audio'],
  ].forEach(([key, desc], idx) => {
    const ry = cy2 + 84 + idx * 35;
    ctx.fillStyle = 'rgba(255,214,120,0.18)'; ctx.beginPath(); ctx.roundRect(cx + 26, ry - 14, 186, 28, 7); ctx.fill();
    txt(ctx, key, cx + 36, ry, '800 17px ui-monospace, Menlo, monospace', '#ffe082', 'left');
    txt(ctx, desc, cx + 226, ry, '600 18px system-ui, sans-serif', '#fff6e2', 'left');
  });

  txt(ctx, 'USE ARROW KEYS + ENTER OR CLICK TO START', W / 2, H - 56, '800 20px system-ui, sans-serif', '#ffe6b0');
  return buttons;
}

export function drawTrackSelect(ctx, ui, tracks) {
  ctx.fillStyle = 'rgba(22,14,34,0.74)'; ctx.fillRect(0, 0, W, H);
  txt(ctx, 'SELECT CIRCUIT', W / 2, 74, '900 48px system-ui, sans-serif', '#ffe03a');
  txt(ctx, ui.mode === 'timetrial' ? 'TIME TRIAL — BEAT YOUR BEST LAP' : 'SINGLE RACE — 3 LAPS · 6 KARTS', W / 2, 118, '700 20px system-ui, sans-serif', '#ffd9a8');

  const buttons = [], cw = 374, ch = 468, gap = 28, x0 = (W - (cw * 3 + gap * 2)) / 2;
  tracks.forEach((tr, i) => {
    const x = x0 + i * (cw + gap), y = 160, sel = ui.trackIdx === i, pal = tr.def.palette;
    card(ctx, x, y, cw, ch, sel, sel ? 'rgba(42,26,56,0.94)' : 'rgba(22,16,34,0.85)');
    const bar = ctx.createLinearGradient(x + 16, 0, x + cw - 16, 0);
    bar.addColorStop(0, pal.skyMid); bar.addColorStop(0.5, pal.skyLow); bar.addColorStop(1, pal.seaFar);
    ctx.fillStyle = bar; ctx.beginPath(); ctx.roundRect(x + 16, y + 16, cw - 32, 12, 6); ctx.fill();
    txt(ctx, tr.name, x + cw / 2, y + 58, '900 24px system-ui, sans-serif', sel ? '#ffe03a' : '#fff8e2');
    ctx.fillStyle = 'rgba(12,18,30,0.65)'; ctx.beginPath(); ctx.roundRect(x + 34, y + 86, cw - 68, 224, 14); ctx.fill();
    drawCircuitOutline(ctx, tr, x + cw / 2, y + 198, 174, 8);
    ctx.fillStyle = 'rgba(56,232,255,0.16)'; ctx.beginPath(); ctx.roundRect(x + 34, y + 324, cw - 68, 34, 10); ctx.fill();
    txt(ctx, `SHORTCUT: ${tr.shortcut.name.toUpperCase()}`, x + cw / 2, y + 341, '800 17px system-ui, sans-serif', '#7cf2ff');
    const words = tr.def.blurb.split(' ');
    let l1 = '', l2 = '';
    for (const w of words) { if ((l1 + ' ' + w).length < 34) l1 = (l1 ? l1 + ' ' : '') + w; else l2 = (l2 ? l2 + ' ' : '') + w; }
    txt(ctx, l1, x + cw / 2, y + 392, '600 18px system-ui, sans-serif', '#f2e4cc');
    txt(ctx, l2, x + cw / 2, y + 418, '600 18px system-ui, sans-serif', '#f2e4cc');
    buttons.push({ x, y, w: cw, h: ch, action: 'track', index: i });
  });

  btn(ctx, buttons, 80, H - 104, 200, 60, '← BACK', 'back');
  btn(ctx, buttons, W - 320, H - 104, 240, 60, 'CHOOSE KART ▶', 'confirm', true, '#f07a2b', '#1b0d12');
  return buttons;
}

export function drawKartSelect(ctx, ui, time) {
  ctx.fillStyle = 'rgba(22,14,34,0.74)'; ctx.fillRect(0, 0, W, H);
  txt(ctx, 'SELECT DRIVER & KART', W / 2, 66, '900 46px system-ui, sans-serif', '#ffe03a');
  const sub = ui.mode === 'gp' ? 'GRAND PRIX — ALL 3 COASTAL CIRCUITS' : `${TRACKS[ui.trackIdx].name.toUpperCase()} — ${ui.mode === 'timetrial' ? 'TIME TRIAL' : 'SINGLE RACE'}`;
  txt(ctx, sub, W / 2, 106, '700 20px system-ui, sans-serif', '#ffd9a8');

  const buttons = [], cw = 376, ch = 250, gx = 24, gy = 22, x0 = (W - (cw * 3 + gx * 2)) / 2;
  DRIVERS.forEach((d, i) => {
    const x = x0 + (i % 3) * (cw + gx), y = 144 + Math.floor(i / 3) * (ch + gy), sel = ui.driverIdx === i;
    card(ctx, x, y, cw, ch, sel, sel ? 'rgba(46,28,60,0.95)' : 'rgba(22,16,34,0.85)');
    ctx.fillStyle = d.body; ctx.beginPath(); ctx.roundRect(x + 12, y + 12, cw - 24, 42, 10); ctx.fill();
    txt(ctx, `#${d.number} ${d.name}`, x + 24, y + 34, '900 22px system-ui, sans-serif', '#181016', 'left');
    const img = getKartSprite(i, sel ? Math.sin(time * 3.5) * 0.6 : 0, sel ? Math.floor(time * 8) : 0);
    ctx.drawImage(img, x + 14, y + 70, 146, 120);
    txt(ctx, d.kart, x + 88, y + 216, '800 17px system-ui, sans-serif', d.trim);
    [['SPD', d.stats.speed], ['ACC', d.stats.accel], ['HND', d.stats.handling], ['WGT', d.stats.weight]].forEach(([lbl, val], si) => {
      const sy = y + 82 + si * 34;
      txt(ctx, lbl, x + 170, sy, '800 16px ui-monospace, Menlo, monospace', '#ffe6b0', 'left');
      for (let p = 0; p < 5; p++) {
        ctx.fillStyle = p < val ? d.body : 'rgba(255,255,255,0.16)';
        ctx.beginPath(); ctx.roundRect(x + 216 + p * 28, sy - 8, 22, 16, 4); ctx.fill();
      }
    });
    buttons.push({ x, y, w: cw, h: ch, action: 'driver', index: i });
  });

  btn(ctx, buttons, 80, H - 96, 200, 58, '← BACK', 'back');
  btn(ctx, buttons, W - 320, H - 96, 240, 58, 'START RACE ▶', 'confirm', true, '#52e06b', '#0e2412');
  return buttons;
}

export function drawPauseOverlay(ctx, ui, muted) {
  ctx.fillStyle = 'rgba(18,12,28,0.68)'; ctx.fillRect(0, 0, W, H);
  const px = W / 2 - 230, py = 180;
  card(ctx, px, py, 460, 420, true, 'rgba(24,18,38,0.94)');
  txt(ctx, 'PAUSED', W / 2, py + 58, '900 44px system-ui, sans-serif', '#ffe03a');
  const buttons = [];
  [
    ['RESUME RACE', 'resume'], ['RESTART RACE', 'restart'],
    [muted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)', 'mute'], ['MAIN MENU', 'menu'],
  ].forEach(([label, action], i) => {
    const sel = ui.pauseIdx === i;
    btn(ctx, buttons, px + 44, py + 114 + i * 70, 372, 54, label, action, sel, sel ? '#f07a2b' : 'rgba(255,255,255,0.08)', sel ? '#1b0d12' : '#fff8e2', { index: i });
  });
  return buttons;
}

export function drawResultsScreen(ctx, race, cup, ui, time) {
  ctx.fillStyle = 'rgba(18,12,28,0.78)'; ctx.fillRect(0, 0, W, H);
  const results = race.results || [], isGp = !!cup, gpDone = isGp && cupFinished(cup);
  const head = gpDone ? 'GRAND PRIX PODIUM!' : race.mode === 'timetrial' ? 'TIME TRIAL COMPLETE' : `${race.track.name.toUpperCase()} — RESULTS`;
  txt(ctx, head, W / 2, 60, '900 46px system-ui, sans-serif', '#ffe03a');

  const podium = gpDone
    ? cupStandings(cup).slice(0, 3).map((s) => ({ driver: s.driver, score: `${s.points} PTS` }))
    : results.slice(0, 3).map((r) => ({ driver: r.driver, score: formatTime(r.time) }));
  card(ctx, 64, 114, 520, 540, false, 'rgba(28,18,44,0.88)');
  txt(ctx, gpDone ? 'CHAMPIONSHIP PODIUM' : 'RACE PODIUM', 324, 152, '800 22px system-ui, sans-serif', '#ffd9a0');

  const baseY = 610;
  for (const [place, x, h, col, idx] of [[2, 158, 140, '#b8c4d4', 1], [1, 324, 196, '#f5b40f', 0], [3, 490, 108, '#c97848', 2]]) {
    const entry = podium[idx]; if (!entry) continue;
    const d = DRIVERS[entry.driver], bob = place === 1 ? Math.abs(Math.sin(time * 4)) * 10 : 0;
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - 72, baseY - h, 144, h, [12, 12, 4, 4]); ctx.fill();
    ctx.strokeStyle = '#241428'; ctx.lineWidth = 3; ctx.stroke();
    txt(ctx, ORD[place - 1], x, baseY - h + 44, '900 40px system-ui, sans-serif', '#1b1020');
    txt(ctx, entry.score, x, baseY - 24, '800 17px system-ui, sans-serif', '#1b1020');
    ctx.drawImage(getKartSprite(entry.driver, place === 1 ? Math.sin(time * 2.5) * 0.4 : 0, Math.floor(time * 6)), x - 68, baseY - h - 106 - bob, 136, 112);
    ctx.fillStyle = d.body; ctx.beginPath(); ctx.roundRect(x - 70, baseY - h - 140 - bob, 140, 28, 8); ctx.fill();
    txt(ctx, d.name.split(' ')[0].toUpperCase(), x, baseY - h - 126 - bob, '900 15px system-ui, sans-serif', '#181016');
  }

  const tx = 612, ty = 114, tw = 604;
  card(ctx, tx, ty, tw, 540, false, 'rgba(28,18,44,0.88)');
  txt(ctx, isGp ? 'RACE TIMES & GRAND PRIX POINTS' : 'FINAL CLASSIFICATION', tx + 26, ty + 38, '900 22px system-ui, sans-serif', '#ffe03a', 'left');
  const totals = isGp ? new Map(cupStandings(cup).map((s) => [s.driver, s.points])) : null;
  results.forEach((r, i) => {
    const ry = ty + 76 + i * 72, d = DRIVERS[r.driver];
    ctx.fillStyle = r.isPlayer ? 'rgba(245,180,15,0.26)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.roundRect(tx + 20, ry, tw - 40, 60, 12); ctx.fill();
    if (r.isPlayer) { ctx.strokeStyle = '#ffe03a'; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.fillStyle = d.body; ctx.beginPath(); ctx.roundRect(tx + 30, ry + 10, 10, 40, 5); ctx.fill();
    txt(ctx, ORD[i] || `${i + 1}TH`, tx + 52, ry + 31, '900 24px system-ui, sans-serif', i ? '#fff8e2' : '#ffe03a', 'left');
    txt(ctx, r.name + (r.isPlayer ? ' ★' : ''), tx + 118, ry + 23, '800 21px system-ui, sans-serif', '#fff8e2', 'left');
    txt(ctx, `BEST LAP ${r.best ? formatTime(r.best) : '--:--.--'}`, tx + 118, ry + 45, '600 16px ui-monospace, Menlo, monospace', '#ffd59a', 'left');
    txt(ctx, formatTime(r.time), tx + tw - (isGp ? 130 : 34), ry + 31, '800 21px ui-monospace, Menlo, monospace', '#fff', 'right');
    if (isGp) txt(ctx, `+${pointsForPlace(i + 1)} (${totals.get(r.driver)})`, tx + tw - 32, ry + 31, '900 19px system-ui, sans-serif', '#ffe03a', 'right');
  });

  const acts = isGp && !gpDone ? [['NEXT GP RACE ▶', 'nextGp'], ['MAIN MENU', 'menu']] : [['RACE AGAIN ▶', 'again'], ['TRACK SELECT', 'tracks'], ['MAIN MENU', 'menu']];
  const buttons = [], bw = 256, gap = 24, bx0 = (W - (acts.length * bw + (acts.length - 1) * gap)) / 2;
  acts.forEach(([label, action], i) => {
    const sel = ui.resultIdx === i;
    btn(ctx, buttons, bx0 + i * (bw + gap), H - 102, bw, 58, label, action, sel, sel ? '#f07a2b' : 'rgba(24,18,38,0.9)', sel ? '#1b0d12' : '#fff8e2', { index: i });
  });
  return buttons;
}
