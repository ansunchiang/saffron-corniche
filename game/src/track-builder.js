// Builds track segments, shortcut lanes, boost pads, item boxes, scenery placements and 2D minimap outline.
import { createRng } from './random.js';
import { SIDE_TYPES } from './track-data.js';

export const SEGMENT_LENGTH = 200, HALF_ROAD = 1000, CURVE_SCALE = 5, CHECKPOINTS = 8;
export const LANE_INNER = 1.6, LANE_OUTER = 2.4, SEPARATOR = 1.47, LANE_WALL = 2.46;
const SHORTCUT_TAPER = 34;
const ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

export function buildTrack(def) {
  const segments = [], sectionStart = [];
  let height = 0;
  def.sections.forEach(([len, turn, hill, o = {}], si) => {
    sectionStart.push(segments.length);
    const peak = (turn * Math.PI) / (2 * len), y0 = height, y1 = height + hill * SEGMENT_LENGTH;
    for (let n = 0; n < len; n++) {
      const deg = peak * Math.sin((Math.PI * (n + 0.5)) / len);
      const sideL = o.tunnel ? 'tunnel' : o.L || def.sideL, sideR = o.tunnel ? 'tunnel' : o.R || def.sideR;
      segments.push({ i: segments.length, section: si, turn: deg, curve: deg * CURVE_SCALE, y1: y0 + (y1 - y0) * ease(n / len), y2: y0 + (y1 - y0) * ease((n + 1) / len), tunnel: !!o.tunnel, sideL, sideR, wallL: SIDE_TYPES[sideL].wall, wallR: SIDE_TYPES[sideR].wall, sc: null, pad: null, sprites: [] });
    }
    height = y1;
  });
  const count = segments.length, length = count * SEGMENT_LENGTH;
  const segAtSec = (s, frac) => Math.min(count - 1, sectionStart[s] + Math.floor(frac * def.sections[s][0]));

  const sc = def.shortcut, scStart = sectionStart[sc.from], scEnd = sectionStart[sc.to] + def.sections[sc.to][0];
  for (let i = scStart; i < scEnd; i++) {
    const k = i - scStart, rest = scEnd - 1 - i;
    const phase = k < SHORTCUT_TAPER ? 'entry' : rest < SHORTCUT_TAPER ? 'exit' : 'lane';
    const t = phase === 'entry' ? (k + 1) / SHORTCUT_TAPER : phase === 'exit' ? 1 - rest / SHORTCUT_TAPER : 1;
    const seg = segments[i], wall = phase === 'entry' ? 1.45 + (LANE_WALL - 1.45) * t : phase === 'exit' ? LANE_WALL - (LANE_WALL - 1.45) * t : LANE_WALL;
    seg.sc = { side: sc.side, phase, t, surface: sc.surface };
    if (sc.side > 0) seg.wallR = wall; else seg.wallL = wall;
  }
  const shortcut = { ...sc, startSeg: scStart, endSeg: scEnd };

  for (const [s, frac, x] of def.pads) { const at = segAtSec(s, frac); for (let n = 0; n < 6; n++) segments[(at + n) % count].pad = { x, w: 0.22, n }; }
  const itemBoxes = [];
  for (const [s, frac, xs] of def.itemRows) { const at = segAtSec(s, frac); for (const x of xs || [-0.6, -0.2, 0.2, 0.6]) itemBoxes.push({ seg: at, z: (at + 0.5) * SEGMENT_LENGTH, x }); }

  decorate(def, segments, shortcut);
  const checkpoints = Array.from({ length: CHECKPOINTS }, (_, k) => (k * length) / CHECKPOINTS);
  return {
    def, id: def.id, name: def.name, segments, count, length, checkpoints, shortcut, itemBoxes, map: buildOutline(segments),
    segAt: (z) => segments[Math.floor(wrapZ(z, length) / SEGMENT_LENGTH) % count],
    heightAt(z) { const w = wrapZ(z, length), seg = segments[Math.floor(w / SEGMENT_LENGTH) % count]; return seg.y1 + (seg.y2 - seg.y1) * ((w % SEGMENT_LENGTH) / SEGMENT_LENGTH); },
  };
}

export const wrapZ = (z, L) => ((z % L) + L) % L;

export function buildOutline(segments) {
  const pts = []; let h = 0, x = 0, y = 0;
  for (const s of segments) { pts.push({ x, y }); h += (s.turn * Math.PI) / 180; x += Math.sin(h); y -= Math.cos(h); }
  const n = pts.length;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    pts[i].x -= (x * i) / n; pts[i].y -= (y * i) / n;
    minX = Math.min(minX, pts[i].x); maxX = Math.max(maxX, pts[i].x);
    minY = Math.min(minY, pts[i].y); maxY = Math.max(maxY, pts[i].y);
  }
  const sz = Math.max(maxX - minX, maxY - minY);
  return pts.map((p) => ({ x: (p.x - (minX + maxX) / 2) / sz, y: (p.y - (minY + maxY) / 2) / sz }));
}

const HOUSE_COLS = ['#fbf4e6', '#f6e7c8', '#efc47a', '#f2a77e', '#fdf8ee', '#e9b866', '#f7d9b0'];

function decorate(def, segments, sc) {
  const rng = createRng(def.id.length * 7919 + def.sections.length * 31), count = segments.length;
  const put = (i, k, x, ex = {}) => segments[((i % count) + count) % count].sprites.push({ k, x, ...ex });
  for (let i = 0; i < count; i++) {
    const seg = segments[i]; if (seg.tunnel) continue;
    for (const s of [-1, 1]) {
      const type = s < 0 ? seg.sideL : seg.sideR, wall = s < 0 ? seg.wallL : seg.wallR;
      if (seg.sc && seg.sc.side === s) {
        if (seg.sc.phase === 'lane' && i % 9 === 0) put(i, rng.pick(['bougainvillea', 'pot', 'lamp']), s * 1.5);
        if (seg.sc.phase === 'lane' && i % 7 === 3) put(i, 'house', s * rng.range(2.95, 3.6), { c: rng.pick(HOUSE_COLS), h: rng.range(0.9, 1.4) });
      } else decorateSide(rng, put, i, s, type, wall);
    }
    if (i % 140 === 70 && def.backdrop !== 'hills') put(i, 'garland', 0);
  }
  put(0, 'finishBanner', 0);
  for (let i = count - 40; i < count + 30; i += 3) { put(i, 'spectators', -1.75 - rng.range(0, 0.3), { c: rng.int(0, 5) }); put(i + 1, 'spectators', 1.78 + rng.range(0, 0.3), { c: rng.int(0, 5) }); }
  for (let i = count - 30; i < count + 30; i += 10) { put(i, 'flag', -1.55); put(i + 5, 'flag', 1.55); }
  put(sc.startSeg - 4, 'shortcutSign', sc.side * 1.52);
  put(sc.startSeg + SHORTCUT_TAPER + 2, 'arch', sc.side * 2.0);
  put(sc.endSeg - SHORTCUT_TAPER - 2, 'arch', sc.side * 2.0);
  if (def.backdrop === 'coast') put(Math.floor(count * 0.18), 'lighthouse', -9);
  if (def.backdrop === 'harbour') put(Math.floor(count * 0.05), 'lighthouse', 8);
}

function decorateSide(rng, put, i, s, type, wall) {
  if (type === 'sea' || type === 'harbour') {
    if (i % 16 === 0) put(i, 'lamp', s * (wall + 0.06));
    if (i % 9 === 4 && rng.chance(0.6)) put(i, 'bougainvillea', s * (wall + 0.04));
    if (type === 'harbour' && i % 6 === 1) put(i, 'bollard', s * (wall - 0.02));
    if (i % 23 === 7) put(i, 'boat', s * rng.range(2.6, 5.5), { c: rng.int(0, 4) });
    if (type === 'harbour' && i % 31 === 11) put(i, 'crates', s * (wall - 0.12));
    if (i % 47 === 20) put(i, 'boat', s * rng.range(8, 14), { c: rng.int(0, 4) });
  } else if (type === 'village' || type === 'market') {
    if (i % 8 === 0) put(i, 'house', s * rng.range(2.3, 3.2), { c: rng.pick(HOUSE_COLS), h: rng.range(0.9, 1.6) });
    if (i % 8 === 4 && rng.chance(0.7)) put(i, 'house', s * rng.range(3.6, 4.6), { c: rng.pick(HOUSE_COLS), h: rng.range(1.2, 2.0) });
    if (i % 12 === 6) put(i, type === 'market' ? 'stall' : rng.pick(['awning', 'lemonTree', 'cypress']), s * (wall + 0.35), { c: rng.int(0, 3) });
    if (i % 10 === 2 && rng.chance(0.6)) put(i, rng.pick(['pot', 'bougainvillea', 'crates']), s * (wall + 0.05));
    if (i % 20 === 13) put(i, 'lamp', s * (wall + 0.05));
  } else if (type === 'rock') {
    if (i % 4 === 0) put(i, 'cliff', s * rng.range(1.75, 2.1), { h: rng.range(0.8, 1.3) });
    if (i % 11 === 5) put(i, 'cypress', s * (wall + 0.15));
  } else if (type === 'terrace') {
    if (i % 6 === 0) put(i, 'terraceWall', s * rng.range(2.2, 2.6));
    if (i % 7 === 3) put(i, rng.pick(['olive', 'lemonTree', 'olive']), s * rng.range(1.85, 3.2));
    if (i % 13 === 8) put(i, 'cypress', s * rng.range(1.7, 2.0));
    if (i % 29 === 17) put(i, 'house', s * rng.range(3.6, 4.6), { c: rng.pick(HOUSE_COLS), h: rng.range(1.0, 1.5) });
  } else if (type === 'olive') {
    if (i % 5 === 0) put(i, 'olive', s * rng.range(1.9, 2.8));
    if (i % 5 === 2 && rng.chance(0.6)) put(i, 'olive', s * rng.range(3.0, 4.5));
    if (i % 17 === 9) put(i, 'cypress', s * rng.range(1.75, 2.1));
    if (i % 37 === 21) put(i, 'vines', s * rng.range(2.2, 3));
  }
}
