// Pre-rendered roadside scenery sprites (offscreen canvases) plus overhead finish banner & garlands.
import { H } from './track-projection.js';

const sprites = new Map();
const AWNING = [['#d9452b', '#fff4e2'], ['#2f6fd0', '#fff4e2'], ['#2a9d8f', '#fff4e2'], ['#f2a51a', '#fff4e2']];
const BOAT = [['#2f6fd0', '#f7f2ea'], ['#d9452b', '#f7f2ea'], ['#2a9d8f', '#f9d65c'], ['#f2a51a', '#2f6fd0'], ['#f7f2ea', '#d9452b']];
const CROWD = ['#d9452b', '#2459d6', '#d8268f', '#6f9a1c', '#f5b40f', '#2fc4b4'];

function make(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
const blob = (g, x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
const rf = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

const PAINTERS = {
  cypress: () => ({ worldW: 380, img: make(50, 210, (g, w, h) => {
    rf(g, w / 2 - 3, h - 18, 6, 18, '#5a3a22');
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#2c4a22'); gr.addColorStop(0.6, '#3f6a2c'); gr.addColorStop(1, '#1f3518');
    g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 0); g.bezierCurveTo(w + 4, h * 0.35, w, h * 0.8, w / 2, h - 12); g.bezierCurveTo(0, h * 0.8, -4, h * 0.35, w / 2, 0); g.fill();
    g.fillStyle = 'rgba(255,210,120,0.25)'; g.beginPath(); g.moveTo(w / 2, 4); g.bezierCurveTo(w * 0.2, h * 0.4, w * 0.15, h * 0.75, w / 2, h - 14); g.lineTo(w * 0.45, 4); g.fill();
  }) }),
  olive: () => ({ worldW: 950, img: make(150, 120, (g, w, h) => {
    g.strokeStyle = '#6b5440'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, h); g.quadraticCurveTo(w / 2 - 14, h - 40, w / 2 + 6, h - 60); g.stroke();
    for (let i = 0; i < 16; i++) blob(g, 20 + (i * 37) % 110, 18 + (i * 23) % 50, 20, 13, i % 3 ? '#7d8f55' : '#a2b27a');
    for (let i = 0; i < 10; i++) blob(g, 30 + (i * 29) % 90, 20 + (i * 17) % 40, 6, 4, '#c8d4a6');
  }) }),
  lemonTree: () => ({ worldW: 720, img: make(110, 120, (g, w, h) => {
    rf(g, w / 2 - 18, h - 26, 36, 26, '#c4532c'); rf(g, w / 2 - 21, h - 28, 42, 6, '#e07a4c');
    g.strokeStyle = '#6b5440'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, h - 26); g.lineTo(w / 2, h - 54); g.stroke();
    blob(g, w / 2, h - 74, 46, 36, '#3f7a2c'); blob(g, w / 2 - 14, h - 82, 26, 20, '#579a3a');
    for (let i = 0; i < 14; i++) blob(g, w / 2 - 36 + (i * 19) % 72, h - 100 + (i * 13) % 50, 5, 6, '#ffe03a');
  }) }),
  lamp: () => ({ worldW: 200, img: make(30, 170, (g, w, h) => {
    rf(g, w / 2 - 2, 24, 4, h - 24, '#2d2a30'); rf(g, w / 2 - 6, h - 8, 12, 8, '#2d2a30');
    rf(g, w / 2 - 9, 4, 18, 4, '#2d2a30'); rf(g, w / 2 - 7, 22, 14, 3, '#2d2a30');
    rf(g, w / 2 - 7, 8, 14, 14, '#ffd77a'); blob(g, w / 2, 15, 14, 14, 'rgba(255,215,122,0.35)');
  }) }),
  bougainvillea: () => ({ worldW: 560, img: make(110, 64, (g) => {
    for (let i = 0; i < 18; i++) blob(g, 10 + (i * 41) % 92, 14 + (i * 13) % 40, 12, 9, i % 4 ? '#2f6a2a' : '#3f7a30');
    for (let i = 0; i < 40; i++) blob(g, 6 + (i * 29) % 98, 8 + (i * 17) % 50, 5, 4, i % 3 ? '#e0288f' : '#ff5fb6');
  }) }),
  pot: () => ({ worldW: 240, img: make(44, 56, (g, w, h) => {
    g.fillStyle = '#c4532c'; g.beginPath(); g.moveTo(6, h - 30); g.lineTo(w - 6, h - 30); g.lineTo(w - 11, h); g.lineTo(11, h); g.fill();
    rf(g, 4, h - 34, w - 8, 6, '#e07a4c'); blob(g, w / 2, h - 40, 18, 12, '#3f7a2c');
    for (let i = 0; i < 6; i++) blob(g, 10 + i * 5, h - 44 + (i % 2) * 6, 3, 3, '#ff5fb6');
  }) }),
  awning: (c) => ({ worldW: 760, img: make(130, 100, (g, w, h) => {
    rf(g, 0, 10, w, h - 10, '#f7ecd8'); rf(g, 20, 50, 34, h - 50, '#5a3a2a'); rf(g, 74, 48, 36, 26, '#2f6f8f');
    const [a, b] = AWNING[c % 4];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? b : a; g.fillRect(i * w / 8 + 2, 18, w / 8 + 1, 26);
      g.beginPath(); g.arc(i * w / 8 + w / 16 + 2, 44, w / 16, 0, Math.PI); g.fill();
    }
  }) }),
  stall: (c) => ({ worldW: 860, img: make(140, 110, (g, w, h) => {
    const [a, b] = AWNING[c % 4], fruit = ['#ffd21f', '#ff8c1a', '#7fbf3a', '#c6d4dc'];
    rf(g, 8, 30, 5, h - 30, '#7a5232'); rf(g, w - 13, 30, 5, h - 30, '#7a5232');
    for (let i = 0; i < 7; i++) rf(g, i * w / 7, 10, w / 7 + 1, 26, i % 2 ? b : a);
    rf(g, 4, h - 44, w - 8, 44, '#a8743f'); rf(g, 4, h - 44, w - 8, 5, '#8f5f2e');
    for (let i = 0; i < 26; i++) blob(g, 12 + (i * 23) % (w - 24), h - 50 + (i % 3) * 5, 6, 5, fruit[(i + c) % 4]);
  }) }),
  crates: () => ({ worldW: 420, img: make(80, 60, (g) => {
    g.strokeStyle = '#6e4520'; g.lineWidth = 3;
    for (const [x, y, s] of [[2, 24, 36], [40, 24, 36], [20, 0, 34]]) {
      rf(g, x, y, s, s, '#b07a42'); g.strokeRect(x + 1.5, y + 1.5, s - 3, s - 3);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + s); g.stroke();
    }
    for (let i = 0; i < 5; i++) blob(g, 26 + i * 6, 4, 4, 4, '#ffd21f');
  }) }),
  bollard: () => ({ worldW: 130, img: make(24, 34, (g, w, h) => {
    rf(g, 4, 8, 16, h - 8, '#2d2a30'); blob(g, w / 2, 9, 10, 6, '#3d3a40'); rf(g, 2, 18, 20, 3, '#c9b48a');
  }) }),
  boat: (c) => ({ worldW: 1350, img: make(190, 130, (g, w, h) => {
    const [a, b] = BOAT[c % 5];
    g.strokeStyle = '#5a4a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, h - 34); g.lineTo(w / 2, 8); g.stroke();
    g.fillStyle = '#fff6e8'; g.beginPath(); g.moveTo(w / 2 + 3, 12); g.lineTo(w / 2 + 52, h - 44); g.lineTo(w / 2 + 3, h - 44); g.fill();
    g.fillStyle = a; g.beginPath(); g.moveTo(6, h - 40); g.lineTo(w - 6, h - 40); g.quadraticCurveTo(w - 20, h - 8, w - 50, h - 6); g.lineTo(46, h - 6); g.quadraticCurveTo(18, h - 10, 6, h - 40); g.fill();
    rf(g, 14, h - 34, w - 28, 7, b); rf(g, 20, h - 4, w - 40, 3, 'rgba(255,255,255,0.5)');
  }) }),
  cliff: () => ({ worldW: 1150, img: make(150, 230, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#c98a52'); gr.addColorStop(0.5, '#b0703f'); gr.addColorStop(1, '#8a5232');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, h); g.lineTo(10, 60); g.lineTo(40, 20); g.lineTo(80, 0); g.lineTo(120, 30); g.lineTo(w, 90); g.lineTo(w, h); g.fill();
    g.strokeStyle = 'rgba(90,50,30,0.5)'; g.lineWidth = 3;
    for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(10 + i * 18, 40 + i * 20); g.lineTo(40 + i * 15, 70 + i * 22); g.stroke(); }
    blob(g, 60, 22, 26, 10, '#6f7d34'); blob(g, 110, 40, 22, 9, '#7f8d3c');
  }) }),
  terraceWall: () => ({ worldW: 1700, img: make(200, 90, (g, w) => {
    g.strokeStyle = 'rgba(110,80,50,0.5)'; g.lineWidth = 2;
    for (let r = 0; r < 3; r++) {
      const y = 10 + r * 28; rf(g, 0, y + 10, w, 18, r % 2 ? '#c8ab80' : '#d6bb90');
      for (let x = 0; x < w; x += 14) g.strokeRect(x + (r % 2) * 7, y + 10, 14, 9);
      for (let x = 6; x < w; x += 22) blob(g, x, y + 6, 10, 8, x % 44 ? '#7d8f55' : '#6a7d45');
    }
  }) }),
  vines: () => ({ worldW: 1500, img: make(200, 70, (g, w) => {
    for (let r = 0; r < 4; r++) for (let x = 4; x < w; x += 12) blob(g, x, 18 + r * 14, 7, 6, r % 2 ? '#5f8a2c' : '#73a03a');
    for (let i = 0; i < 20; i++) blob(g, 8 + i * 10, 26 + (i % 4) * 12, 3, 4, '#6b3a7a');
  }) }),
  spectators: (c) => ({ worldW: 760, img: make(130, 90, (g, w, h) => {
    for (let i = 0; i < 9; i++) {
      const x = 8 + i * 14 + (i % 2) * 3, y = h - (i % 2 ? 6 : 14);
      rf(g, x - 6, y - 30, 12, 30, CROWD[(i + c) % 6]);
      blob(g, x, y - 38, 6, 7, ['#f0c8a0', '#c68a5a', '#8a5a3a'][i % 3]);
      blob(g, x, y - 43, 6, 3, ['#3a2a1a', '#e8c070', '#1a1a1a'][(i + c) % 3]);
      if (i % 3 === 1) { rf(g, x + 5, y - 66, 2, 30, '#2d2a30'); rf(g, x + 7, y - 66, 16, 10, CROWD[(i + c + 2) % 6]); }
    }
  }) }),
  flag: () => ({ worldW: 230, img: make(36, 150, (g, w, h) => {
    rf(g, 4, 6, 3, h - 6, '#2d2a30');
    for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) rf(g, 7 + q * 9, 8 + r * 8, 9, 8, (r + q) % 2 ? '#111' : '#fafafa');
  }) }),
  house: (c, hh) => ({ worldW: 2500, img: make(220, Math.round(170 * hh), (g, w, h) => {
    rf(g, 10, 26, w - 20, h - 26, c); rf(g, w - 60, 26, 50, h - 26, 'rgba(140,70,40,0.16)');
    g.fillStyle = '#c4532c'; g.beginPath(); g.moveTo(0, 30); g.lineTo(w / 2, 4); g.lineTo(w, 30); g.fill();
    for (let x = 8; x < w; x += 14) rf(g, x, 26, 6, 5, '#a8401f');
    const sh = ['#2f7fb0', '#3f8a5a', '#2f5f9f', '#b05a3a'][Math.floor(h + w) % 4];
    for (let y = 44; y < h - 40; y += 44) for (let x = 28; x < w - 40; x += 52) {
      rf(g, x, y, 22, 28, '#3a2a24'); rf(g, x - 8, y, 8, 28, sh); rf(g, x + 22, y, 8, 28, sh);
      if ((x + y) % 3 === 0) { rf(g, x - 10, y + 28, 42, 3, '#2d2a30'); for (let f = 0; f < 6; f++) blob(g, x - 6 + f * 7, y + 26, 4, 3, '#ff5fb6'); }
    }
    rf(g, w / 2 - 14, h - 40, 28, 40, '#5a3a2a');
  }) }),
  lighthouse: () => ({ worldW: 1600, img: make(120, 330, (g, w, h) => {
    g.fillStyle = '#8a5a44'; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w / 2, h - 90, w, h); g.fill();
    g.fillStyle = '#f7f2ea'; g.beginPath(); g.moveTo(w / 2 - 18, h - 60); g.lineTo(w / 2 + 18, h - 60); g.lineTo(w / 2 + 11, 50); g.lineTo(w / 2 - 11, 50); g.fill();
    for (let i = 0; i < 4; i++) rf(g, w / 2 - 16 + i, 80 + i * 50, 32 - i * 2, 18, '#d0472b');
    rf(g, w / 2 - 14, 34, 28, 16, '#2d2a30'); rf(g, w / 2 - 10, 36, 20, 12, '#fff2b0');
    g.fillStyle = '#d0472b'; g.beginPath(); g.moveTo(w / 2 - 16, 34); g.lineTo(w / 2, 16); g.lineTo(w / 2 + 16, 34); g.fill();
  }) }),
  arch: () => ({ worldW: 1900, img: make(200, 190, (g, w, h) => {
    g.fillStyle = '#f2e8d4'; g.beginPath(); g.rect(0, 0, w, h); g.moveTo(30, h); g.lineTo(30, 80); g.quadraticCurveTo(w / 2, 10, w - 30, 80); g.lineTo(w - 30, h); g.fill('evenodd');
    g.strokeStyle = '#c9b48a'; g.lineWidth = 6; g.beginPath(); g.moveTo(30, h); g.lineTo(30, 80); g.quadraticCurveTo(w / 2, 10, w - 30, 80); g.lineTo(w - 30, h); g.stroke();
    rf(g, 0, 0, w, 8, '#c4532c');
    for (let i = 0; i < 30; i++) blob(g, (i * 37) % w, 10 + (i * 11) % 40, 9, 7, i % 3 ? '#e0288f' : '#2f6a2a');
  }) }),
  shortcutSign: () => ({ worldW: 520, img: make(90, 110, (g, w, h) => {
    rf(g, w / 2 - 3, 40, 6, h - 40, '#5a3a2a');
    g.fillStyle = '#f5b40f'; g.beginPath(); g.moveTo(4, 6); g.lineTo(w - 22, 6); g.lineTo(w - 2, 26); g.lineTo(w - 22, 46); g.lineTo(4, 46); g.fill();
    g.strokeStyle = '#7a3b12'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#7a3b12'; g.font = 'bold 17px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('VICO', w / 2 - 8, 32);
  }) }),
};

export function spriteImage(kind, s) {
  const key = kind + (s.c ?? '') + (s.h ? s.h.toFixed(1) : '');
  let sp = sprites.get(key);
  if (!sp) { const fn = PAINTERS[kind]; if (!fn) return null; sp = kind === 'house' ? fn(s.c, Math.round(s.h * 5) / 5) : fn(s.c || 0); sprites.set(key, sp); }
  return sp;
}

export function drawSceneSprite(ctx, s, pt, fogAlpha) {
  const sp = spriteImage(s.k, s); if (!sp) return;
  const dw = sp.worldW * (s.k === 'cliff' ? s.h || 1 : 1) * pt.scale * 640, dh = dw * (sp.img.height / sp.img.width);
  if (dw < 1.5 || pt.x + dw / 2 < -50 || pt.x - dw / 2 > 1330) return;
  if (fogAlpha < 1) ctx.globalAlpha = fogAlpha;
  ctx.drawImage(sp.img, pt.x - dw / 2, pt.y - dh, dw, dh);
  ctx.globalAlpha = 1;
}

export function drawOverhead(ctx, kind, b, time) {
  const { p1 } = b, s = p1.scale * (H / 2), lx = p1.x - 1.42 * p1.w, rx = p1.x + 1.42 * p1.w, top = p1.y - 1500 * s, pw = Math.max(2, 50 * s);
  rf(ctx, lx - pw / 2, top, pw, p1.y - top, '#2d2a30'); rf(ctx, rx - pw / 2, top, pw, p1.y - top, '#2d2a30');
  if (kind === 'finishBanner') {
    const bh = 300 * s, cw = (rx - lx) / 16;
    for (let r = 0; r < 2; r++) for (let q = 0; q < 16; q++) rf(ctx, lx + q * cw, top + (r * bh) / 2, cw + 0.5, bh / 2 + 0.5, (r + q) % 2 ? '#111' : '#fafafa');
    rf(ctx, lx + (rx - lx) * 0.3, top - bh * 0.15, (rx - lx) * 0.4, bh * 1.3, '#f5b40f');
    if (bh > 8) { ctx.fillStyle = '#7a1f12'; ctx.font = `900 ${Math.round(bh * 0.9)}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ARRIVO', p1.x, top + bh * 0.52); ctx.textBaseline = 'alphabetic'; }
  } else {
    const cols = ['#d9452b', '#f5b40f', '#2fc4b4', '#d8268f', '#2459d6', '#fff4e2'], sag = 160 * s;
    for (let i = 0; i < 14; i++) {
      const t0 = i / 14, t1 = (i + 1) / 14, x0 = lx + (rx - lx) * t0, x1 = lx + (rx - lx) * t1;
      const y0 = top + sag * 4 * t0 * (1 - t0), y1 = top + sag * 4 * t1 * (1 - t1);
      ctx.fillStyle = cols[i % 6]; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo((x0 + x1) / 2, (y0 + y1) / 2 + 120 * s + Math.sin(time * 4 + i) * 10 * s); ctx.fill();
    }
  }
}
