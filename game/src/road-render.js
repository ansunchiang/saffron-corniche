// Road band renderer: verges, asphalt, kerbs, lines, grid boxes, boost chevrons, skids, walls and tunnel rings.
import { LANE_OUTER, SEPARATOR, LANE_WALL } from './track-builder.js';
import { W, H } from './track-projection.js';

const fogCache = new Map();
let hazeRGB = [255, 207, 154];

export const hexToRgb = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
export function setHaze(hex) { hazeRGB = hexToRgb(hex); fogCache.clear(); }

export function fogged(hex, fog) {
  const step = Math.round(fog * 15), key = hex + step;
  let c = fogCache.get(key);
  if (!c) {
    const [r, g, b] = hexToRgb(hex), t = (step / 15) * 0.85;
    c = `rgb(${Math.round(r + (hazeRGB[0] - r) * t)},${Math.round(g + (hazeRGB[1] - g) * t)},${Math.round(b + (hazeRGB[2] - b) * t)})`;
    fogCache.set(key, c);
  }
  return c;
}

const GROUND = { sea: ['#1897a8', '#138b9f'], stone: ['#dcc49e', '#d3b991'], rock: ['#b88a58', '#ad7e4e'], grass: ['#9aa64c', '#8f9b45'], tunnel: ['#3b2d22', '#34281e'] };
const GROUND_OF = { sea: 'sea', harbour: 'sea', village: 'stone', market: 'stone', rock: 'rock', terrace: 'grass', olive: 'grass', tunnel: 'tunnel' };
const WALL = { sea: ['#f3e6cd', '#dccaa8'], harbour: ['#d9cdb8', '#bfb197'], village: ['#fbf6ec', '#e7dcc8'], market: ['#efdcbc', '#d8c19c'], rock: ['#a77748', '#8e6239'], terrace: ['#d2b88f', '#bba078'], olive: ['#cdb187', '#b69a72'] };
const LANE = { steps: ['#efe4cc', '#bfae8e'], planks: ['#b27b43', '#8f5f2e'], gravel: ['#d3bb90', '#c3aa80'] };

export function strip(ctx, b, a, c, col) {
  const { p1, p2 } = b; ctx.fillStyle = col; ctx.beginPath();
  ctx.moveTo(p1.x + a * p1.w, p1.y); ctx.lineTo(p1.x + c * p1.w, p1.y); ctx.lineTo(p2.x + c * p2.w, p2.y); ctx.lineTo(p2.x + a * p2.w, p2.y); ctx.fill();
}

export function wallFace(ctx, b, at, h, col, cap) {
  const { p1, p2 } = b, h1 = h * p1.scale * (H / 2), h2 = h * p2.scale * (H / 2), x1 = p1.x + at * p1.w, x2 = p2.x + at * p2.w;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x1, p1.y); ctx.lineTo(x2, p2.y); ctx.lineTo(x2, p2.y - h2); ctx.lineTo(x1, p1.y - h1); ctx.fill();
  if (cap) {
    const t1 = Math.max(2, h1 * 0.16), t2 = Math.max(1, h2 * 0.16);
    ctx.fillStyle = cap; ctx.beginPath(); ctx.moveTo(x1, p1.y - h1); ctx.lineTo(x2, p2.y - h2); ctx.lineTo(x2, p2.y - h2 + t2); ctx.lineTo(x1, p1.y - h1 + t1); ctx.fill();
  }
}

export function drawRoadSurface(ctx, b, track, time, skids) {
  const seg = b.seg, f = b.fog, alt = Math.floor(seg.i / 3) % 2, pal = track.def.palette, { p1, p2 } = b;
  const gl = GROUND[GROUND_OF[seg.sideL]], gr = GROUND[GROUND_OF[seg.sideR]];
  ctx.fillStyle = fogged(gl[alt], f); ctx.beginPath(); ctx.moveTo(-200, p1.y); ctx.lineTo(Math.max(p1.x, p2.x), p1.y); ctx.lineTo(Math.max(p1.x, p2.x), p2.y); ctx.lineTo(-200, p2.y); ctx.fill();
  ctx.fillStyle = fogged(gr[alt], f); ctx.beginPath(); ctx.moveTo(W + 200, p1.y); ctx.lineTo(Math.min(p1.x, p2.x), p1.y); ctx.lineTo(Math.min(p1.x, p2.x), p2.y); ctx.lineTo(W + 200, p2.y); ctx.fill();
  if ((GROUND_OF[seg.sideL] === 'sea' || GROUND_OF[seg.sideR] === 'sea') && seg.i % 7 === 0 && f < 0.8) {
    const side = GROUND_OF[seg.sideL] === 'sea' ? -1 : 1;
    strip(ctx, b, side * 2.2, side * 2.6, fogged('#7fd6d6', f)); strip(ctx, b, side * 4.2, side * 4.9, fogged('#5cc4cc', f));
  }
  if (seg.sc) {
    const s = seg.sc.side, c = fogged(LANE[seg.sc.surface][seg.i % 2], f);
    if (seg.sc.phase === 'lane') {
      strip(ctx, b, s * SEPARATOR, s * LANE_WALL, c);
      if (seg.sc.surface === 'planks' && seg.i % 2 === 0) strip(ctx, b, s * (SEPARATOR + 0.05), s * (LANE_WALL - 0.05), fogged('#6e4520', f));
    } else strip(ctx, b, s, s * (s > 0 ? seg.wallR : seg.wallL), c);
  }
  strip(ctx, b, -1, 1, fogged(alt ? pal.road : pal.road2, f));
  const kerb = fogged(alt ? pal.kerbA : pal.kerbB, f);
  strip(ctx, b, -1.12, -1, kerb); strip(ctx, b, 1, 1.12, kerb);
  if (f < 0.9) {
    const ln = fogged(pal.line, f);
    strip(ctx, b, -0.97, -0.94, ln); strip(ctx, b, 0.94, 0.97, ln);
    if (Math.floor(seg.i / 4) % 2 === 0) strip(ctx, b, -0.018, 0.018, ln);
  }
  if (seg.i < 2) for (let c = 0; c < 10; c++) strip(ctx, b, -1 + c * 0.2, -0.8 + c * 0.2, (c + seg.i) % 2 ? '#111' : '#fafafa');
  const fromEnd = track.count - seg.i;
  if (fromEnd > 2 && fromEnd < 32 && (fromEnd % 9 === 3 || fromEnd % 9 === 5)) {
    const xc = fromEnd % 9 === 3 ? -0.42 : 0.42;
    strip(ctx, b, xc - 0.24, xc + 0.24, 'rgba(255,255,255,0.85)');
    strip(ctx, b, xc - 0.2, xc + 0.2, fogged(alt ? pal.road : pal.road2, f));
  }
  if (seg.pad) {
    const { x, w, n } = seg.pad, glow = 0.6 + 0.4 * Math.sin(time * 10 - n * 0.9);
    strip(ctx, b, x - w, x + w, `rgba(255,${120 + Math.floor(80 * glow)},20,0.95)`);
    if (n % 2 === 0) chevron(ctx, b, x, w * 0.8, `rgba(255,250,${150 + Math.floor(100 * glow)},1)`);
  }
  const marks = skids && skids.get(seg.i);
  if (marks && f < 0.7) for (const m of marks) strip(ctx, b, m - 0.025, m + 0.025, 'rgba(30,22,20,0.38)');
}

function chevron(ctx, b, x, w, col) {
  const { p1, p2 } = b; ctx.fillStyle = col; ctx.beginPath();
  ctx.moveTo(p1.x + (x - w) * p1.w, p1.y); ctx.lineTo(p2.x + x * p2.w, p2.y); ctx.lineTo(p1.x + (x + w) * p1.w, p1.y);
  ctx.lineTo(p1.x + (x + w * 0.5) * p1.w, p1.y); ctx.lineTo(p2.x + x * p2.w, p2.y + (p1.y - p2.y) * 0.55); ctx.lineTo(p1.x + (x - w * 0.5) * p1.w, p1.y); ctx.fill();
}

export function drawRoadWalls(ctx, b) {
  const seg = b.seg, f = b.fog; if (seg.tunnel) return;
  for (const side of [-1, 1]) {
    const type = side < 0 ? seg.sideL : seg.sideR, wall = side < 0 ? seg.wallL : seg.wallR;
    const sc = seg.sc && seg.sc.side === side ? seg.sc : null, sh = seg.i % 2, cols = WALL[type];
    if (sc && sc.phase === 'lane') {
      wallFace(ctx, b, side * SEPARATOR, 520, fogged(sh ? '#fbf6ec' : '#ece2cf', f), fogged('#c8623a', f));
      wallFace(ctx, b, side * LANE_WALL, 700, fogged(sh ? '#f6e7c8' : '#eedbb5', f), fogged('#c8623a', f));
    } else if (sc) wallFace(ctx, b, side * wall, 300, fogged(cols[sh], f), fogged('#fff8ea', f));
    else if (type !== 'rock') wallFace(ctx, b, side * wall, type === 'sea' || type === 'harbour' ? 230 : 280, fogged(cols[sh], f), fogged('#fff8ea', f));
    else wallFace(ctx, b, side * wall, 180, fogged(cols[sh], f), null);
  }
}

export function drawTunnelRing(ctx, b, isMouth) {
  const { p1 } = b; if (p1.y < -50) return;
  const s = p1.scale * (H / 2), wx = 1.3 * p1.w, ceil = 1500 * s, arch = 420 * s, mw = 7 * p1.w, mh = 5200 * s;
  ctx.fillStyle = isMouth ? '#9b6a3f' : fogged(b.seg.i % 4 < 2 ? '#5a4330' : '#4c3828', Math.min(1, b.fog * 0.6));
  ctx.beginPath();
  ctx.moveTo(p1.x - mw, p1.y + 4); ctx.bezierCurveTo(p1.x - mw * 0.7, p1.y - mh * 0.8, p1.x - mw * 0.25, p1.y - mh, p1.x, p1.y - mh);
  ctx.bezierCurveTo(p1.x + mw * 0.3, p1.y - mh, p1.x + mw * 0.75, p1.y - mh * 0.7, p1.x + mw, p1.y + 4); ctx.closePath();
  ctx.moveTo(p1.x - wx, p1.y + 2); ctx.lineTo(p1.x - wx, p1.y - ceil + arch); ctx.quadraticCurveTo(p1.x - wx, p1.y - ceil, p1.x - wx + arch, p1.y - ceil);
  ctx.lineTo(p1.x + wx - arch, p1.y - ceil); ctx.quadraticCurveTo(p1.x + wx, p1.y - ceil, p1.x + wx, p1.y - ceil + arch); ctx.lineTo(p1.x + wx, p1.y + 2); ctx.closePath();
  ctx.fill('evenodd');
  if (isMouth) {
    ctx.strokeStyle = '#e8cfa0'; ctx.lineWidth = Math.max(2, 70 * s);
    ctx.beginPath(); ctx.moveTo(p1.x - wx, p1.y); ctx.lineTo(p1.x - wx, p1.y - ceil + arch); ctx.quadraticCurveTo(p1.x - wx, p1.y - ceil, p1.x - wx + arch, p1.y - ceil);
    ctx.lineTo(p1.x + wx - arch, p1.y - ceil); ctx.quadraticCurveTo(p1.x + wx, p1.y - ceil, p1.x + wx, p1.y - ceil + arch); ctx.lineTo(p1.x + wx, p1.y); ctx.stroke();
    ctx.fillStyle = '#6f7d34';
    for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.ellipse(p1.x + i * mw * 0.16, p1.y - mh * (0.96 - Math.abs(i) * 0.075), 300 * s, 160 * s, 0, 0, Math.PI * 2); ctx.fill(); }
  } else if (b.seg.i % 8 === 0) {
    ctx.fillStyle = '#ffd77a'; const lw = 60 * s, lh = 120 * s;
    ctx.fillRect(p1.x - wx + lw * 0.4, p1.y - ceil * 0.55, lw, lh); ctx.fillRect(p1.x + wx - lw * 1.4, p1.y - ceil * 0.55, lw, lh);
  }
}

export { LANE_OUTER };
