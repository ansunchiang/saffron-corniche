// Golden-hour parallax backdrop layers painted once per track into wide offscreen canvases.
import { createRng } from './random.js';
import { W, H } from './track-projection.js';

const LAYER_W = 2560, cache = new Map();
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export function backdropFor(track) {
  if (!cache.has(track.id)) {
    const def = track.def, rng = createRng(def.id.length * 101 + 7);
    cache.set(track.id, { clouds: paintClouds(rng), far: paintFar(rng, def), near: paintNear(rng, def) });
  }
  return cache.get(track.id);
}

function paintClouds(rng) {
  const c = canvas(LAYER_W, 220), g = c.getContext('2d');
  for (let i = 0; i < 9; i++) {
    const cx = (i + rng.range(0.1, 0.9)) * (LAYER_W / 9), cy = rng.range(40, 170), s = rng.range(0.7, 1.5);
    for (let j = 0; j < 7; j++) {
      const px = cx + rng.range(-90, 90) * s, py = cy + rng.range(-14, 10) * s, r = rng.range(22, 46) * s;
      const gr = g.createLinearGradient(0, py - r, 0, py + r);
      gr.addColorStop(0, 'rgba(255,236,200,0.95)'); gr.addColorStop(0.6, 'rgba(255,170,140,0.85)'); gr.addColorStop(1, 'rgba(190,110,150,0.6)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, r * 1.9, r * 0.75, 0, 0, Math.PI * 2); g.fill();
    }
  }
  return c;
}

function paintFar(rng, def) {
  const c = canvas(LAYER_W, 140), g = c.getContext('2d'), base = 140;
  if (def.backdrop === 'hills') {
    for (let l = 0; l < 2; l++) {
      g.fillStyle = l ? '#a77fa0' : '#c49aa8'; g.beginPath(); g.moveTo(0, base);
      for (let x = 0; x <= LAYER_W; x += 40) g.lineTo(x, base - 50 - l * 25 - 38 * Math.sin(x / 260 + l * 2) - 20 * Math.sin(x / 97));
      g.lineTo(LAYER_W, base); g.fill();
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const x = rng.range(0, LAYER_W), w = rng.range(120, 320), h = rng.range(18, 46);
      g.fillStyle = i % 2 ? '#9c7fa8' : '#8a73a0'; g.beginPath(); g.moveTo(x - w / 2, base);
      g.bezierCurveTo(x - w * 0.3, base - h, x + w * 0.1, base - h * 1.2, x + w / 2, base); g.fill();
    }
  }
  return c;
}

function house(g, rng, x, y, w, h) {
  g.fillStyle = rng.pick(['#fffaf0', '#f7e8c8', '#f2c46e', '#f3a27a', '#fbe3d0', '#e8b45c', '#fff']); g.fillRect(x, y - h, w, h);
  g.fillStyle = 'rgba(120,60,40,0.18)'; g.fillRect(x + w * 0.72, y - h, w * 0.28, h);
  g.fillStyle = rng.chance(0.7) ? '#c4532c' : '#d9714a'; g.fillRect(x - 1, y - h - 3, w + 2, 4);
  g.fillStyle = rng.chance(0.5) ? '#2f6f8f' : '#5a3a2a';
  for (let wy = y - h + 6; wy < y - 4; wy += 9) for (let wx = x + 3; wx < x + w - 4; wx += 8) if (rng.chance(0.55)) g.fillRect(wx, wy, 3, 4);
}

function paintNear(rng, def) {
  const hgt = 300, c = canvas(LAYER_W, hgt), g = c.getContext('2d'), base = hgt;
  if (def.backdrop === 'coast') {
    g.fillStyle = '#7a4f5c'; g.beginPath(); g.moveTo(100, base); g.bezierCurveTo(200, base - 125, 420, base - 135, 560, base - 42); g.lineTo(600, base); g.fill();
    g.fillStyle = '#f7f2ea'; g.fillRect(392, base - 178, 18, 86);
    g.fillStyle = '#d0472b'; for (let i = 0; i < 3; i++) g.fillRect(392, base - 168 + i * 24, 18, 9);
    g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(401, base - 184, 9, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,240,170,0.35)'; g.beginPath(); g.moveTo(401, base - 184); g.lineTo(560, base - 212); g.lineTo(560, base - 162); g.fill();
    cliffVillage(g, rng, 1150, 2350, base, 230); cliffVillage(g, rng, 700, 1000, base, 110);
  } else if (def.backdrop === 'harbour') {
    g.fillStyle = '#b97a5c'; g.beginPath(); g.moveTo(0, base); g.lineTo(0, base - 90);
    for (let x = 0; x <= LAYER_W; x += 60) g.lineTo(x, base - 90 - 50 * Math.sin(x / 400) - 20 * Math.sin(x / 130));
    g.lineTo(LAYER_W, base); g.fill();
    for (let x = 0; x < LAYER_W; x += rng.range(20, 34)) {
      const top = base - 60 - 50 * Math.sin(x / 400) - 20 * Math.sin(x / 130);
      for (let y = base - 10; y > top; y -= rng.range(18, 26)) house(g, rng, x, y, rng.range(18, 30), rng.range(16, 24));
    }
    dome(g, 900, base - 150); dome(g, 1900, base - 140);
    g.fillStyle = '#6e5a5a'; g.fillRect(200, base - 14, 700, 14); g.fillRect(1500, base - 12, 600, 12);
    for (let i = 0; i < 12; i++) mast(g, 230 + i * 55, base - 14);
    for (let i = 0; i < 9; i++) mast(g, 1540 + i * 60, base - 12);
    g.fillStyle = '#f7f2ea'; g.fillRect(880, base - 70, 14, 56); g.fillStyle = '#2f6fd0'; g.fillRect(880, base - 60, 14, 8); g.fillRect(880, base - 40, 14, 8);
  } else {
    for (let l = 0; l < 3; l++) {
      const top = 130 + l * 50, pts = [];
      g.fillStyle = ['#9c9a55', '#8a9148', '#77843e'][l]; g.beginPath(); g.moveTo(0, base);
      for (let x = 0; x <= LAYER_W; x += 32) { const y = base - (hgt - top) + 36 * Math.sin(x / 300 + l * 1.7) + 22 * Math.sin(x / 111 + l); pts.push([x, y]); g.lineTo(x, y); }
      g.lineTo(LAYER_W, base); g.fill();
      g.strokeStyle = 'rgba(230,200,140,0.45)'; g.lineWidth = 2;
      for (let row = 1; row < 6; row++) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y + row * 16) : g.moveTo(x, y + row * 16)); g.stroke(); }
      g.fillStyle = ['#6f7a3a', '#5f6c30', '#4f5c28'][l];
      for (const [x, y] of pts) if (rng.chance(0.6)) { g.beginPath(); g.arc(x + rng.range(-10, 10), y + rng.range(10, 60), rng.range(4, 8), 0, Math.PI * 2); g.fill(); }
      if (l === 1) for (let v = 0; v < 3; v++) for (let i = 0; i < 14; i++) house(g, rng, 400 + v * 800 + rng.range(-60, 60), base - (hgt - top) + 30 + rng.range(-10, 20), rng.range(14, 24), rng.range(12, 20));
    }
    g.fillStyle = '#3f5a2a'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(rng.range(0, LAYER_W), base - rng.range(10, 120), 4, 16, 0, 0, Math.PI * 2); g.fill(); }
  }
  return c;
}

function cliffVillage(g, rng, x0, x1, base, height) {
  const gr = g.createLinearGradient(0, base - height, 0, base); gr.addColorStop(0, '#d98a52'); gr.addColorStop(1, '#8e4f3a');
  g.fillStyle = gr; g.beginPath(); g.moveTo(x0, base);
  const tops = [];
  for (let x = x0; x <= x1; x += 20) { const y = base - height * Math.sin(Math.PI * (x - x0) / (x1 - x0)) ** 0.6 + 8 * Math.sin(x / 31); tops.push([x, y]); g.lineTo(x, y); }
  g.lineTo(x1, base); g.fill();
  for (const [x, top] of tops) for (let y = top + 16; y < base - 26; y += rng.range(16, 22)) if (rng.chance(0.78)) house(g, rng, x + rng.range(-6, 6), y, rng.range(16, 26), rng.range(14, 22));
  const mid = tops[Math.floor(tops.length / 2)]; dome(g, mid[0], mid[1] + 8);
}

function dome(g, x, y) {
  g.fillStyle = '#fbf4e6'; g.fillRect(x - 10, y - 30, 20, 30); g.fillRect(x + 12, y - 52, 8, 52);
  g.fillStyle = '#2f7fb0'; g.beginPath(); g.arc(x, y - 30, 11, Math.PI, 0); g.fill();
  g.fillStyle = '#c4532c'; g.beginPath(); g.moveTo(x + 10, y - 52); g.lineTo(x + 16, y - 62); g.lineTo(x + 22, y - 52); g.fill();
}

function mast(g, x, y) {
  g.strokeStyle = '#4a3a3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 38); g.stroke();
  g.fillStyle = '#fff6e8'; g.beginPath(); g.moveTo(x + 1, y - 36); g.lineTo(x + 14, y - 6); g.lineTo(x + 1, y - 6); g.fill();
}

function tile(ctx, img, off, y) {
  const ox = ((off % LAYER_W) + LAYER_W) % LAYER_W;
  for (let x = -ox; x < W + 400; x += LAYER_W) ctx.drawImage(img, x - 200, y);
}

export function drawBackdrop(ctx, track, cam, time) {
  const pal = track.def.palette, bd = backdropFor(track), hz = cam.horizon;
  const sky = ctx.createLinearGradient(0, -300, 0, hz);
  sky.addColorStop(0, pal.skyTop); sky.addColorStop(0.55, pal.skyMid); sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky; ctx.fillRect(-300, -400, W + 600, hz + 400);
  const sunX = W * 0.62 - (((cam.bgX * 0.15 * W) % (W * 2)) + W * 2) % (W * 2) + W * 0.5;
  const glow = ctx.createRadialGradient(sunX, hz - 60, 10, sunX, hz - 60, 360);
  glow.addColorStop(0, 'rgba(255,250,220,0.95)'); glow.addColorStop(0.15, 'rgba(255,220,140,0.7)'); glow.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 360, hz - 420, 720, 720);
  ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sunX, hz - 60, 46, 0, Math.PI * 2); ctx.fill();
  tile(ctx, bd.clouds, cam.bgX * 0.2 * W, hz - 300);
  tile(ctx, bd.far, cam.bgX * 0.35 * W, hz - 138);
  const sea = ctx.createLinearGradient(0, hz, 0, H); sea.addColorStop(0, pal.seaFar); sea.addColorStop(1, pal.seaNear);
  ctx.fillStyle = sea; ctx.fillRect(-300, hz, W + 600, H - hz + 400);
  ctx.fillStyle = 'rgba(255,240,190,0.85)';
  for (let i = 0; i < 70; i++) {
    const y = hz + 2 + i * i * 0.08, x = sunX + Math.sin(i * 12.9898 + Math.floor(time * 6 + i) * 1.7) * (14 + i * 3.2);
    ctx.fillRect(x - (6 + i * 0.3), y, 12 + i * 0.6, 1.5 + i * 0.03);
  }
  tile(ctx, bd.near, cam.bgX * 0.6 * W, hz - 298);
  ctx.strokeStyle = 'rgba(60,40,60,0.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 263 + time * (18 + i * 4) - cam.bgX * 300) % (W + 200) + W + 200) % (W + 200) - 100;
    const by = hz - 170 - i * 22 + Math.sin(time * 1.3 + i) * 8, flap = Math.sin(time * 8 + i * 2) * 5;
    ctx.beginPath(); ctx.moveTo(bx - 9, by - flap); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by); ctx.quadraticCurveTo(bx + 4, by - 4, bx + 9, by - flap); ctx.stroke();
  }
}
