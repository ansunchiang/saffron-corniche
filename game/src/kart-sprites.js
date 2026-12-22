// Crisp 2x procedural kart sprites (5 lean frames per driver), boost flames, drift sparks,
// spin stars, item boxes and the four readable power-ups.
import { DRIVERS } from './kart-roster.js';

const cache = new Map(), LEANS = [-1, -0.5, 0, 0.5, 1], TIER_COL = ['', '#38d9ff', '#ff9914', '#e048ff'];
const ell = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const tri = (g, a, b, c, d, e, f) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.closePath(); };

function paintKartFrame(d, lean, wp) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 264;
  const g = c.getContext('2d'); g.scale(2, 2);
  const cx = 80, sh = lean * 11;

  g.fillStyle = '#25232b'; g.fillRect(cx - 46, 92, 92, 10);
  for (const s of [-1, 1]) {
    const px = cx + s * 22 + sh * 0.2, fx = cx + s * 39 + sh * 0.7;
    g.fillStyle = '#484a56'; g.fillRect(px - 6, 76, 12, 20);
    g.fillStyle = '#1b1b22'; ell(g, px, 95, 5, 3.5); g.fill(); g.strokeStyle = '#d4d8e2'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#1d1c22'; rr(g, fx - 10, 68, 20, 26, 5); g.fill();
    g.fillStyle = '#383742'; g.fillRect(fx - 7, 72 + wp * 4, 14, 4);
  }
  g.fillStyle = d.dark;
  g.beginPath(); g.moveTo(cx - 48 + sh * 0.25, 95); g.lineTo(cx - 42 + sh * 0.5, 62);
  g.lineTo(cx + 42 + sh * 0.5, 62); g.lineTo(cx + 48 + sh * 0.25, 95); g.closePath(); g.fill();

  const bg = g.createLinearGradient(0, 56, 0, 104);
  bg.addColorStop(0, d.trim); bg.addColorStop(0.28, d.body); bg.addColorStop(1, d.dark);
  g.fillStyle = bg; g.beginPath(); g.moveTo(cx - 42 + sh * 0.3, 98);
  g.quadraticCurveTo(cx - 44 + sh * 0.4, 68, cx - 28 + sh * 0.5, 58);
  g.lineTo(cx + 28 + sh * 0.5, 58);
  g.quadraticCurveTo(cx + 44 + sh * 0.4, 68, cx + 42 + sh * 0.3, 98); g.closePath();
  g.fill(); g.strokeStyle = 'rgba(20,14,18,0.68)'; g.lineWidth = 2.4; g.stroke();

  g.fillStyle = d.trim; rr(g, cx - 32 + sh * 0.25, 72, 64, 14, 5); g.fill();
  g.strokeStyle = d.dark; g.lineWidth = 1.8; g.stroke();
  g.fillStyle = '#fffdf6'; circ(g, cx + sh * 0.25, 86, 11); g.fill();
  g.strokeStyle = '#25232b'; g.lineWidth = 1.8; g.stroke();
  g.fillStyle = '#25232b'; g.font = '900 14px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(d.number), cx + sh * 0.25, 87);

  for (const s of [-1, 1]) {
    const tx = cx + s * 49 + sh * 0.12, tw = 24 + (s * lean > 0 ? 3 : -2);
    g.fillStyle = '#19181e'; rr(g, tx - tw / 2, 74, tw, 44, 7); g.fill();
    g.strokeStyle = '#09090c'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#33313d'; for (let t = 0; t < 3; t++) g.fillRect(tx - tw / 2 + 3, 79 + ((t * 13 + wp * 6) % 34), tw - 6, 4);
    g.fillStyle = d.trim; g.fillRect(tx - s * (tw / 2 - 2), 88, 3, 16);
  }

  const dx = cx + sh * 0.85;
  g.fillStyle = d.suit; g.beginPath(); g.ellipse(dx, 56, 22, 16, lean * 0.18, Math.PI, 0);
  g.lineTo(dx + 20, 68); g.lineTo(dx - 20, 68); g.closePath(); g.fill();
  g.fillStyle = d.trim; g.fillRect(dx - 13, 44, 26, 6);
  g.fillStyle = '#232028'; circ(g, dx - 19, 54 + lean * 4, 5); g.fill(); circ(g, dx + 19, 54 - lean * 4, 5); g.fill();

  const hx = cx + sh * 1.15, hy = 31 + Math.abs(lean) * 2, r = d.helmet === 'big' ? 21 : 18;
  g.save(); g.translate(hx, hy); g.rotate(lean * 0.16);
  const hg = g.createRadialGradient(-5, -7, 3, 0, 0, r);
  hg.addColorStop(0, '#fff'); hg.addColorStop(0.35, d.body); hg.addColorStop(1, d.dark);
  g.fillStyle = hg; circ(g, 0, 0, r); g.fill(); g.strokeStyle = '#1b1820'; g.lineWidth = 2.2; g.stroke();
  if (Math.abs(lean) > 0.2) { g.fillStyle = '#1c2a3a'; ell(g, lean * 11, 2, 7, 6); g.fill(); }
  if (d.helmet === 'stripe') { g.fillStyle = '#fff5cc'; g.fillRect(-4, -r + 1, 8, r * 2 - 2); g.fillStyle = '#d9452b'; g.fillRect(-1.5, -r + 1, 3, r * 2 - 2); }
  else if (d.helmet === 'fin') { g.fillStyle = '#bcd3ff'; tri(g, 0, -r - 12, 5, -r + 5, -5, -r + 5); g.fill(); g.strokeStyle = '#11307d'; g.lineWidth = 2; g.stroke(); }
  else if (d.helmet === 'ponytail') { g.fillStyle = '#4a1c38'; g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(-lean * 18 - 10, 14, -lean * 22 - 4, 27); g.quadraticCurveTo(6 - lean * 12, 22, 7, 10); g.fill(); g.fillStyle = '#ffc4e6'; circ(g, 0, 8, 5); g.fill(); }
  else if (d.helmet === 'leaf') { g.fillStyle = '#b9f052'; g.strokeStyle = '#2d4708'; g.lineWidth = 1.5; ell(g, -6, -r - 4, 8, 4, -0.5); g.fill(); g.stroke(); ell(g, 6, -r - 4, 8, 4, 0.5); g.fill(); g.stroke(); }
  else if (d.helmet === 'big') { g.fillStyle = '#ffd0b8'; g.fillRect(-r + 3, -4, (r - 3) * 2, 7); g.fillStyle = '#fff'; circ(g, 0, -1, 4); g.fill(); }
  else if (d.helmet === 'goggles') { g.fillStyle = '#243540'; g.fillRect(-r + 1, -6, (r - 1) * 2, 8); g.fillStyle = '#fff5b8'; ell(g, -7, -2, 6, 4.5); g.fill(); ell(g, 7, -2, 6, 4.5); g.fill(); }
  g.restore();
  return c;
}

export function getKartSprite(di, lean, wp) {
  const idx = lean < -0.65 ? 0 : lean < -0.22 ? 1 : lean > 0.65 ? 4 : lean > 0.22 ? 3 : 2;
  const k = `${di}_${idx}_${wp & 1}`;
  let img = cache.get(k);
  if (!img) { img = paintKartFrame(DRIVERS[di], LEANS[idx], wp & 1); cache.set(k, img); }
  return img;
}

export function drawKart(ctx, k, pt, time) {
  const dw = 500 * pt.scale * 640;
  if (dw < 4 || pt.x + dw < -40 || pt.x - dw > 1320) return;
  const dh = dw * (132 / 160), hop = k.hop > 0 ? Math.sin((k.hop / 0.2) * Math.PI) * dh * 0.25 : 0;
  const wob = k.offroad && k.speed > 1000 ? Math.sin(time * 42 + k.id) * dh * 0.025 : 0;
  ctx.save();
  ctx.fillStyle = 'rgba(20,16,24,0.38)'; ell(ctx, pt.x, pt.y - dh * 0.03, dw * 0.43, dh * 0.13); ctx.fill();
  if (k.invuln > 0 && Math.floor(time * 16) % 2 === 0) ctx.globalAlpha = 0.48;
  ctx.translate(pt.x, pt.y - hop + wob);
  if (k.spinTime > 0) { const c = Math.cos(k.spinAngle); ctx.rotate(Math.sin(k.spinAngle) * 0.24); ctx.scale(Math.sign(c || 1) * Math.max(0.22, Math.abs(c)), 1); }
  else ctx.rotate(k.yaw * 0.42);
  ctx.drawImage(getKartSprite(k.driverIndex, k.steerVis, Math.floor(k.wheel)), -dw / 2, -dh, dw, dh);

  if (k.boostTime > 0 && k.spinTime <= 0) {
    const fl = (0.75 + 0.3 * Math.sin(time * 45 + k.id)) * (k.boostKind === 'espresso' ? 1.45 : 1);
    for (const s of [-1, 1]) {
      const fx = s * dw * 0.14 + k.steerVis * dw * 0.02, fy = -dh * 0.24;
      ctx.fillStyle = k.boostKind === 'espresso' ? '#ff5412' : '#ffaa18'; tri(ctx, fx - dw * 0.05, fy, fx, fy + dh * 0.3 * fl, fx + dw * 0.05, fy); ctx.fill();
      ctx.fillStyle = '#fff9c4'; tri(ctx, fx - dw * 0.025, fy, fx, fy + dh * 0.18 * fl, fx + dw * 0.025, fy); ctx.fill();
    }
  }
  if (k.drift && k.driftTier > 0 && k.spinTime <= 0) {
    const col = TIER_COL[k.driftTier], r = dw * (0.048 + k.driftTier * 0.017);
    for (const s of [-1, 1]) {
      const sx = s * dw * 0.31, sy = -dh * 0.12;
      const g = ctx.createRadialGradient(sx, sy, r * 0.1, sx, sy, r * 1.4);
      g.addColorStop(0, '#fff'); g.addColorStop(0.42, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; circ(ctx, sx, sy, r * 1.4); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, dw * 0.013);
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI * 0.85 + i * 0.42 + Math.sin(time * 24 + i + s) * 0.2, len = r * (1.2 + 0.55 * ((i + Math.floor(time * 18)) % 2));
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a) * len, sy + Math.sin(a) * len * 0.65); ctx.stroke();
      }
      ctx.fillStyle = '#fff'; circ(ctx, sx, sy, r * 0.32); ctx.fill();
    }
  }
  ctx.restore();

  if (k.spinTime > 0) for (let i = 0; i < 4; i++) { const a = time * 10 + (i * Math.PI) / 2; drawStar(ctx, pt.x + Math.cos(a) * dw * 0.38, pt.y - dh * 1.08 + Math.sin(a) * dh * 0.1, Math.max(5, dw * 0.085), i % 2 ? '#ffe03a' : '#fff'); }
  if (k.draft > 0.25 && k.spinTime <= 0) {
    ctx.strokeStyle = `rgba(255,250,220,${0.25 + k.draft * 0.55})`; ctx.lineWidth = Math.max(1.5, dw * 0.018);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(pt.x + s * dw * 0.44, pt.y - dh * 0.7); ctx.quadraticCurveTo(pt.x + s * dw * 0.52, pt.y - dh * 0.35, pt.x + s * dw * 0.34, pt.y - dh * 0.05); ctx.stroke(); }
  }
}

export function drawStar(ctx, x, y, r, col) {
  ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = '#7a3b12'; ctx.lineWidth = Math.max(1.2, r * 0.18); ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, rad = i % 2 ? r * 0.45 : r; if (i) ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); else ctx.moveTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}

export function drawItemBox(ctx, pt, time, idx) {
  const s = 340 * pt.scale * 640; if (s < 3 || pt.x + s < -20 || pt.x - s > 1300) return;
  const cy = pt.y - s * 0.72 + Math.sin(time * 4.5 + idx) * s * 0.15;
  ctx.fillStyle = 'rgba(20,16,24,0.3)'; ell(ctx, pt.x, pt.y - s * 0.05, s * 0.42, s * 0.14); ctx.fill();
  ctx.save(); ctx.translate(pt.x, cy);
  const g = ctx.createRadialGradient(0, 0, s * 0.1, 0, 0, s * 0.85);
  g.addColorStop(0, 'rgba(255,244,180,0.9)'); g.addColorStop(0.55, 'rgba(255,155,40,0.42)'); g.addColorStop(1, 'rgba(255,155,40,0)');
  ctx.fillStyle = g; circ(ctx, 0, 0, s * 0.85); ctx.fill();
  ctx.rotate(Math.sin(time * 2.6 + idx) * 0.25 + Math.PI / 4);
  const half = s * 0.36 * (0.88 + 0.12 * Math.sin(time * 7 + idx)), bg = ctx.createLinearGradient(-half, -half, half, half);
  bg.addColorStop(0, '#fff299'); bg.addColorStop(0.5, '#ff8e2b'); bg.addColorStop(1, '#e0288f');
  ctx.fillStyle = bg; rr(ctx, -half, -half, half * 2, half * 2, s * 0.08); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, s * 0.06); ctx.stroke();
  ctx.rotate(-Math.PI / 4);
  if (s > 10) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#6b210c'; ctx.lineWidth = Math.max(1.5, s * 0.06); ctx.font = `900 ${Math.round(s * 0.56)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText('?', 0, 1); ctx.fillText('?', 0, 1); }
  ctx.restore();
}

export function drawWorldItem(ctx, it, pt, time) {
  const s = 330 * pt.scale * 640; if (s < 3 || pt.x + s < -40 || pt.x - s > 1320) return;
  ctx.save();
  if (it.type === 'oil') {
    ctx.fillStyle = '#1f1615'; ell(ctx, pt.x, pt.y - s * 0.08, s * 0.65, s * 0.25); ctx.fill();
    ctx.fillStyle = '#5a4332'; ell(ctx, pt.x - s * 0.14, pt.y - s * 0.1, s * 0.24, s * 0.08, -0.2); ctx.fill();
    ctx.fillStyle = '#c45a2a'; ell(ctx, pt.x + s * 0.26, pt.y - s * 0.2, s * 0.18, s * 0.14, 0.4); ctx.fill(); ctx.strokeStyle = '#ffe2b8'; ctx.lineWidth = Math.max(1.2, s * 0.04); ctx.stroke();
  } else if (it.type === 'orb') {
    const cy = pt.y - s * 0.42 - Math.abs(Math.sin(it.spin * 11)) * s * 0.22;
    ctx.fillStyle = 'rgba(20,16,24,0.32)'; ell(ctx, pt.x, pt.y - s * 0.04, s * 0.36, s * 0.12); ctx.fill();
    const g = ctx.createRadialGradient(pt.x, cy, s * 0.08, pt.x, cy, s * 0.68);
    g.addColorStop(0, 'rgba(255,248,140,0.95)'); g.addColorStop(0.55, 'rgba(255,190,15,0.5)'); g.addColorStop(1, 'rgba(255,160,0,0)');
    ctx.fillStyle = g; circ(ctx, pt.x, cy, s * 0.68); ctx.fill();
    const og = ctx.createRadialGradient(pt.x - s * 0.1, cy - s * 0.1, s * 0.05, pt.x, cy, s * 0.37);
    og.addColorStop(0, '#fffce0'); og.addColorStop(0.5, '#ffd21f'); og.addColorStop(1, '#d97b00');
    ctx.fillStyle = og; circ(ctx, pt.x, cy, s * 0.37); ctx.fill(); ctx.strokeStyle = '#6b3a00'; ctx.lineWidth = Math.max(1.5, s * 0.055); ctx.stroke();
    ctx.fillStyle = '#4e9a2a'; ell(ctx, pt.x + s * 0.1, cy - s * 0.36, s * 0.15, s * 0.075, -0.4); ctx.fill();
  } else if (it.type === 'lantern') {
    const cy = pt.y - s * 0.64 + Math.sin(time * 12) * s * 0.09;
    const g = ctx.createRadialGradient(pt.x, cy, s * 0.08, pt.x, cy, s * 0.96);
    g.addColorStop(0, 'rgba(255,250,200,0.95)'); g.addColorStop(0.45, 'rgba(255,70,100,0.75)'); g.addColorStop(1, 'rgba(255,50,80,0)');
    ctx.fillStyle = g; circ(ctx, pt.x, cy, s * 0.96); ctx.fill();
    ctx.fillStyle = '#ff3358'; ell(ctx, pt.x, cy, s * 0.36, s * 0.44); ctx.fill(); ctx.strokeStyle = '#ffe082'; ctx.lineWidth = Math.max(1.6, s * 0.06); ctx.stroke();
    ctx.fillStyle = '#fff5b8'; ell(ctx, pt.x, cy, s * 0.15, s * 0.35); ctx.fill();
    ctx.fillStyle = '#f5b40f'; ctx.fillRect(pt.x - s * 0.19, cy - s * 0.48, s * 0.38, s * 0.09); ctx.fillRect(pt.x - s * 0.17, cy + s * 0.39, s * 0.34, s * 0.08);
    ctx.strokeStyle = 'rgba(255,245,170,0.95)'; ctx.lineWidth = Math.max(1.6, s * 0.05); ctx.setLineDash([s * 0.25, s * 0.16]);
    ctx.beginPath(); ctx.arc(pt.x, cy, s * 0.58, time * 5, time * 5 + Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
}

export function drawItemIcon(ctx, type, cx, cy, r, time = 0) {
  ctx.save(); ctx.translate(cx, cy);
  if (type === 'orb') {
    const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r * 0.85);
    g.addColorStop(0, '#fffce0'); g.addColorStop(0.55, '#ffd21f'); g.addColorStop(1, '#cc6e00');
    ctx.fillStyle = g; circ(ctx, 0, r * 0.06, r * 0.72); ctx.fill(); ctx.strokeStyle = '#5a2e00'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#4e9a2a'; ell(ctx, r * 0.2, -r * 0.62, r * 0.3, r * 0.15, -0.4); ctx.fill(); ctx.strokeStyle = '#244d12'; ctx.lineWidth = 2; ctx.stroke();
  } else if (type === 'oil') {
    ctx.fillStyle = '#221a1c'; ell(ctx, 0, r * 0.62, r * 0.75, r * 0.22); ctx.fill();
    ctx.fillStyle = '#d0592b'; ell(ctx, 0, r * 0.1, r * 0.44, r * 0.54); ctx.fill(); ctx.strokeStyle = '#5c210e'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#e8804a'; ctx.fillRect(-r * 0.18, -r * 0.68, r * 0.36, r * 0.28);
    ctx.fillStyle = '#d0592b'; ctx.fillRect(-r * 0.26, -r * 0.74, r * 0.52, r * 0.12);
    ctx.strokeStyle = '#d0592b'; ctx.lineWidth = 4;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 0.42, -r * 0.16, r * 0.18, s > 0 ? -1.4 : 1.7, s > 0 ? 1.4 : 4.5); ctx.stroke(); }
  } else if (type === 'espresso') {
    ctx.rotate(-0.35);
    ctx.fillStyle = '#ff6a14'; tri(ctx, -r * 0.26, r * 0.46, 0, r * (0.95 + 0.1 * Math.sin(time * 18)), r * 0.26, r * 0.46); ctx.fill();
    ctx.fillStyle = '#fff5b8'; tri(ctx, -r * 0.14, r * 0.46, 0, r * 0.76, r * 0.14, r * 0.46); ctx.fill();
    ctx.fillStyle = '#f2c14e'; ctx.beginPath();
    ctx.moveTo(-r * 0.34, r * 0.48); ctx.lineTo(-r * 0.22, -r * 0.04); ctx.lineTo(-r * 0.36, -r * 0.46);
    ctx.lineTo(r * 0.36, -r * 0.46); ctx.lineTo(r * 0.22, -r * 0.04); ctx.lineTo(r * 0.34, r * 0.48); ctx.closePath();
    ctx.fill(); ctx.strokeStyle = '#5a2e08'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#d9452b'; tri(ctx, -r * 0.36, -r * 0.46, 0, -r * 0.78, r * 0.36, -r * 0.46); ctx.fill(); ctx.stroke();
  } else if (type === 'lantern') {
    const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.9);
    g.addColorStop(0, '#fff5b8'); g.addColorStop(0.55, '#ff4568'); g.addColorStop(1, 'rgba(255,40,80,0)');
    ctx.fillStyle = g; circ(ctx, 0, 0, r * 0.9); ctx.fill();
    ctx.fillStyle = '#ff385c'; ell(ctx, 0, 0, r * 0.54, r * 0.64); ctx.fill(); ctx.strokeStyle = '#ffe082'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#fff5b8'; ell(ctx, 0, 0, r * 0.2, r * 0.52); ctx.fill();
    ctx.fillStyle = '#f5b40f'; ctx.fillRect(-r * 0.28, -r * 0.7, r * 0.56, r * 0.14); ctx.fillRect(-r * 0.24, r * 0.56, r * 0.48, r * 0.14);
  }
  ctx.restore();
}
