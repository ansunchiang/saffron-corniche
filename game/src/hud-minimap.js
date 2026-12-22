// Race HUD and minimap: high-contrast panels readable at thumbnail width.
import { ITEMS, ITEM_KEYS } from './items-powerups.js';
import { drawItemIcon } from './kart-sprites.js';
import { DRIFT_TIERS } from './kart-physics.js';
import { W, H } from './track-projection.js';

const ORD = ['', '1ST', '2ND', '3RD', '4TH', '5TH', '6TH'];
const POS_COL = ['', '#ffe03a', '#e6edf7', '#f0a060', '#9ec4ff', '#d8a6ff', '#ff9b8a'];
const TIER_COL = ['#38d9ff', '#ff9914', '#e048ff'];

export function formatTime(sec) {
  const s = Math.max(0, sec), m = Math.floor(s / 60), r = s - m * 60, w = Math.floor(r);
  return `${m}:${String(w).padStart(2, '0')}.${String(Math.floor((r - w) * 100)).padStart(2, '0')}`;
}

function panel(ctx, x, y, w, h, r = 16, st = 'rgba(255,214,120,0.75)') {
  ctx.fillStyle = 'rgba(24,18,34,0.82)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = st; ctx.lineWidth = 2.5; ctx.stroke();
}

function outlined(ctx, text, x, y, fill, sw = 6, sc = '#1b1024') {
  ctx.strokeStyle = sc; ctx.lineWidth = sw; ctx.strokeText(text, x, y);
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}

export function drawHud(ctx, race, focus, fx, time, muted, cup) {
  if (!focus) return;
  ctx.save(); ctx.textBaseline = 'middle';

  if (race.mode !== 'timetrial') {
    panel(ctx, 24, 20, 218, 94, 20);
    const lbl = ORD[focus.position] || `${focus.position}TH`;
    ctx.font = '900 54px system-ui,sans-serif'; ctx.textAlign = 'left';
    outlined(ctx, lbl, 38, 69, POS_COL[focus.position] || '#fff', 6);
    const tw = ctx.measureText(lbl).width;
    ctx.fillStyle = 'rgba(255,244,220,0.82)'; ctx.font = '800 24px system-ui,sans-serif';
    ctx.fillText(`/ ${race.karts.length}`, 46 + tw, 77);
  } else {
    panel(ctx, 24, 20, 210, 74, 18);
    ctx.fillStyle = '#ffe03a'; ctx.font = '900 24px system-ui,sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('TIME TRIAL', 42, 57);
  }

  if (race.mode !== 'timetrial') {
    const sz = 104, sx = W / 2 - sz / 2, sy = 16, glow = !!(focus.item || focus.roulette > 0);
    panel(ctx, sx, sy, sz, sz, 20, glow ? '#ffe03a' : 'rgba(255,214,120,0.45)');
    if (glow) {
      const g = ctx.createRadialGradient(W / 2, sy + 52, 8, W / 2, sy + 52, 52);
      g.addColorStop(0, 'rgba(255,240,170,0.28)'); g.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(sx + 2, sy + 2, sz - 4, sz - 4, 18); ctx.fill();
    }
    const shown = focus.roulette > 0 ? ITEM_KEYS[Math.floor(time * 16) % ITEM_KEYS.length] : focus.item;
    ctx.textAlign = 'center';
    if (shown) {
      drawItemIcon(ctx, shown, W / 2, sy + 49, 36, time);
      ctx.font = '800 18px system-ui,sans-serif';
      outlined(ctx, ITEMS[shown].name.toUpperCase(), W / 2, sy + sz + 18, '#fff8e2', 4);
    } else {
      ctx.fillStyle = 'rgba(255,244,220,0.34)'; ctx.font = '800 18px system-ui,sans-serif';
      ctx.fillText('ITEM', W / 2, sy + 52);
    }
  }

  panel(ctx, W - 266, 20, 242, 100, 20);
  const lap = Math.min(race.laps, Math.max(1, focus.lap + 1));
  ctx.textAlign = 'right';
  ctx.fillStyle = lap === race.laps ? '#ffe03a' : '#fff8e2';
  ctx.font = '900 34px system-ui,sans-serif'; ctx.fillText(`LAP ${lap} / ${race.laps}`, W - 40, 51);
  ctx.fillStyle = '#ffd99e'; ctx.font = '800 24px ui-monospace,Menlo,monospace';
  ctx.fillText(formatTime(race.time), W - 40, 90);
  if (cup) { ctx.fillStyle = 'rgba(255,244,220,0.85)'; ctx.font = '800 18px system-ui,sans-serif'; ctx.fillText(`GP RACE ${cup.round + 1}/3`, W - 40, 138); }
  if (muted) {
    panel(ctx, W - 134, 150, 110, 34, 10, '#ff7a59');
    ctx.fillStyle = '#ffcfb8'; ctx.font = '800 18px system-ui,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('MUTED [M]', W - 79, 167);
  }

  drawMinimap(ctx, race, focus, 24, H - 208, 184, 184);
  drawSpeedometer(ctx, focus, W - 246, H - 172, 222, 148, time);

  if (race.phase === 'countdown') drawCountdown(ctx, race.countdown, focus);
  else if (race.time < 1.0 && race.phase === 'racing') drawGoBanner(ctx, race.time);

  ctx.textAlign = 'center';
  if ((focus.warned || 0) > 0 && race.phase === 'racing') {
    const p = 0.55 + 0.45 * Math.sin(time * 24);
    panel(ctx, W / 2 - 155, H - 92, 310, 54, 16, `rgba(255,70,95,${p})`);
    ctx.fillStyle = `rgba(255,95,115,${p})`; ctx.font = '900 25px system-ui,sans-serif';
    ctx.fillText('! LANTERN INCOMING !', W / 2, H - 65);
  }
  if (focus.wrongWay && race.phase === 'racing') {
    panel(ctx, W / 2 - 140, 156, 280, 56, 16, '#ff4d4d');
    ctx.fillStyle = '#ff6b6b'; ctx.font = '900 30px system-ui,sans-serif'; ctx.fillText('WRONG WAY!', W / 2, 184);
  }
  if (focus.inLane && race.phase === 'racing') {
    panel(ctx, W / 2 - 165, 150, 330, 44, 14, '#7cf2ff');
    ctx.fillStyle = '#9ef7ff'; ctx.font = '900 21px system-ui,sans-serif';
    ctx.fillText(`SHORTCUT: ${race.track.shortcut.name.toUpperCase()}`, W / 2, 172);
  }
  if (focus.finished) {
    ctx.font = '900 58px system-ui,sans-serif';
    outlined(ctx, `${ORD[focus.position] || focus.position} PLACE — FINISH!`, W / 2, 178, '#ffe03a', 10);
  } else if (fx && fx.banners.length > 0) {
    const b = fx.banners[fx.banners.length - 1];
    ctx.save(); ctx.globalAlpha = Math.min(1, (1 - b.t / b.dur) * 2.5);
    const sc = 1 + Math.max(0, 0.2 - b.t * 1.4);
    ctx.translate(W / 2, 178); ctx.scale(sc, sc);
    ctx.font = '900 44px system-ui,sans-serif';
    outlined(ctx, b.text, 0, 0, b.colour, 8);
    ctx.restore();
  }
  ctx.restore();
}

export function drawCircuitOutline(ctx, track, cx, cy, size, lw = 7) {
  const pts = track.map, n = pts.length;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < n; i += 4) { const x = cx + pts[i].x * size, y = cy + pts[i].y * size; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(15,10,22,0.85)'; ctx.lineWidth = lw + 4; ctx.stroke();
  ctx.strokeStyle = '#fff5dc'; ctx.lineWidth = lw; ctx.stroke();
  const sc = track.shortcut;
  ctx.beginPath();
  for (let i = sc.startSeg; i <= sc.endSeg; i += 3) { const p = pts[i % n]; if (i === sc.startSeg) ctx.moveTo(cx + p.x * size, cy + p.y * size); else ctx.lineTo(cx + p.x * size, cy + p.y * size); }
  ctx.strokeStyle = '#38e8ff'; ctx.lineWidth = Math.max(3, lw * 0.55); ctx.stroke();
  const p0 = pts[0], p1 = pts[6 % n], a = Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 2;
  const sx = cx + p0.x * size, sy = cy + p0.y * size;
  ctx.strokeStyle = '#ff4d2e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(sx - Math.cos(a) * 9, sy - Math.sin(a) * 9); ctx.lineTo(sx + Math.cos(a) * 9, sy + Math.sin(a) * 9); ctx.stroke();
}

function drawMinimap(ctx, race, focus, x, y, w, h) {
  panel(ctx, x, y, w, h, 20);
  const cx = x + w / 2, cy = y + h / 2 + 4, sz = w * 0.72, pts = race.track.map, n = pts.length;
  drawCircuitOutline(ctx, race.track, cx, cy, sz, 6);
  for (const k of [...race.karts].sort((a, b) => (a === focus ? 1 : b === focus ? -1 : 0))) {
    const p = pts[(Math.floor((k.z / race.track.length) * n) % n + n) % n];
    ctx.fillStyle = k.driver.body;
    ctx.beginPath(); ctx.arc(cx + p.x * sz, cy + p.y * sz, k === focus ? 8 : 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = k === focus ? '#fff' : '#1b1024'; ctx.lineWidth = k === focus ? 3 : 2; ctx.stroke();
  }
}

function drawSpeedometer(ctx, focus, x, y, w, h, time) {
  const boost = focus.boostTime > 0, gx = x + w / 2, gy = y + 84;
  panel(ctx, x, y, w, h, 20, boost ? '#ff9914' : 'rgba(255,214,120,0.75)');
  const kmh = Math.max(0, Math.round((focus.speed / 100) * 1.35));
  const frac = Math.min(1.25, Math.max(0, focus.speed / (focus.stats.maxSpeed * 1.15)));
  ctx.lineCap = 'round'; ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(255,244,220,0.16)'; ctx.beginPath(); ctx.arc(gx, gy, 64, Math.PI * 0.85, Math.PI * 2.15); ctx.stroke();
  ctx.strokeStyle = boost ? '#ff7a14' : frac > 0.85 ? '#ffe03a' : '#2fc4b4';
  ctx.beginPath(); ctx.arc(gx, gy, 64, Math.PI * 0.85, Math.PI * 0.85 + Math.PI * 1.3 * Math.min(1, frac)); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = boost ? '#ffe03a' : '#fff'; ctx.font = '900 44px system-ui,sans-serif'; ctx.fillText(String(kmh), gx, gy - 4);
  ctx.fillStyle = 'rgba(255,235,195,0.85)'; ctx.font = '800 18px system-ui,sans-serif'; ctx.fillText(boost ? 'BOOST!' : 'KM/H', gx, gy + 28);
  const py = y + h - 18;
  for (let t = 0; t < 3; t++) {
    const px = x + 36 + t * 54;
    ctx.fillStyle = focus.drift && focus.driftTier > t ? TIER_COL[t] : 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(px, py - 5, 42, 10, 5); ctx.fill();
    if (focus.drift && focus.driftTier === t) {
      const prev = t ? DRIFT_TIERS[t - 1] : 0;
      const pct = Math.min(1, Math.max(0, (focus.driftCharge - prev) / (DRIFT_TIERS[t] - prev)));
      ctx.fillStyle = TIER_COL[t]; ctx.beginPath(); ctx.roundRect(px, py - 5, 42 * pct, 10, 5); ctx.fill();
    }
  }
  if (boost) { ctx.fillStyle = `rgba(255,155,30,${0.16 + 0.08 * Math.sin(time * 24)})`; ctx.beginPath(); ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 18); ctx.fill(); }
}

function drawCountdown(ctx, cd, focus) {
  // Compact top gantry with 3 signal lamps + bold countdown number beside them (never covers ARRIVO)
  const gw = 432, gh = 86, gx = W / 2 - gw / 2, gy = 134;
  panel(ctx, gx, gy, gw, gh, 22, '#ffe03a');
  const lit = cd <= 3 ? (cd <= 2 ? (cd <= 1 ? 3 : 2) : 1) : 0;
  for (let i = 0; i < 3; i++) {
    const lx = gx + 58 + i * 86, ly = gy + 43;
    ctx.fillStyle = '#120d1a'; ctx.beginPath(); ctx.arc(lx, ly, 26, 0, Math.PI * 2); ctx.fill();
    if (i < lit) {
      const g = ctx.createRadialGradient(lx, ly, 3, lx, ly, 28);
      g.addColorStop(0, '#fff7cc'); g.addColorStop(0.5, cd <= 0.55 ? '#ffae19' : '#ff3b30'); g.addColorStop(1, 'rgba(255,50,30,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 28, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,230,170,0.6)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(lx, ly, 23, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.font = cd > 3 ? '900 32px system-ui,sans-serif' : '900 60px system-ui,sans-serif';
  outlined(ctx, cd > 3 ? 'SET' : String(Math.ceil(cd)), gx + 360, gy + 46, cd <= 1 ? '#ffe03a' : '#fff8e2', 7);
  ctx.font = '800 18px system-ui,sans-serif';
  outlined(ctx, focus.revHeld ? 'ENGINE REVVING!' : 'HOLD UP ON "1" FOR BOOST START', W / 2, gy + 104, focus.revHeld ? '#7cf2ff' : '#ffe6b0', 4);
}

function drawGoBanner(ctx, elapsed) {
  ctx.save(); ctx.globalAlpha = Math.max(0, 1 - elapsed);
  ctx.translate(W / 2, 200); ctx.scale(1 + elapsed * 0.35, 1 + elapsed * 0.35);
  ctx.font = '900 108px system-ui,sans-serif'; ctx.textAlign = 'center';
  outlined(ctx, 'GO!', 0, 0, '#5eff7a', 12, '#102418');
  ctx.restore();
}
