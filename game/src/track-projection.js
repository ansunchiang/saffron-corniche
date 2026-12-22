// The chase camera and the pseudo-3D projection: each road segment ahead is projected to a screen
// band (curves bend the road by accumulated offsets, hills by height), the camera rolls into bends
// and widens its field of view under boost. Also projects any world point for sprites and effects.

import { SEGMENT_LENGTH, HALF_ROAD, wrapZ } from './track-builder.js';
import { clamp, lerp } from './random.js';

export const W = 1280, H = 800;
export const DRAW_DISTANCE = 230;
const CURVE_WORLD = 0.7;     // how strongly segment curvature bends the road on screen

export function createChaseCamera() {
  return { z: 0, x: 0, y: 920, height: 860, dist: 790, fov: 96, depth: 1, horizon: 318, roll: 0, bgX: 0, shake: 0 };
}

/** Follows the kart from behind: lags a little sideways, rises with hills, rolls into bends. */
export function updateChaseCamera(cam, kart, track, dt, snap = false) {
  const t = snap ? 1 : Math.min(1, dt * 6);
  const boost = kart.boostTime > 0 ? 1 : 0;
  cam.fov = lerp(cam.fov, 96 + boost * 13 + Math.max(0, kart.speed / kart.stats.maxSpeed - 0.9) * 18, snap ? 1 : Math.min(1, dt * 4));
  cam.depth = 1 / Math.tan(((cam.fov / 2) * Math.PI) / 180);
  cam.dist = 790 * (cam.depth / 1.0355);
  cam.x = lerp(cam.x, kart.x * HALF_ROAD * 0.78, t);
  cam.z = wrapZ(kart.z - cam.dist, track.length);
  const groundY = track.heightAt(kart.z);
  cam.y = snap ? groundY + cam.height : lerp(cam.y, groundY + cam.height, Math.min(1, dt * 10));
  const seg = track.segAt(kart.z + 1500);
  const ratio = clamp(kart.speed / kart.stats.maxSpeed, 0, 1.4);
  cam.roll = lerp(cam.roll, -seg.curve * ratio * 0.012 - kart.steerVis * 0.01, snap ? 1 : Math.min(1, dt * 3));
  cam.bgX += seg.curve * ratio * dt * 0.012;
  cam.shake = Math.max(0, cam.shake - dt * 3);
}

function project(cam, xWorld, yWorld, zRel, out) {
  const cz = Math.max(zRel, 40);
  const scale = cam.depth / cz;
  out.scale = scale;
  out.x = W / 2 + scale * (xWorld - cam.x) * (W / 2);
  out.y = cam.horizon - scale * (yWorld - cam.y) * (H / 2);
  out.w = scale * HALF_ROAD * (W / 2);
  return out;
}

/** Projects DRAW_DISTANCE segments ahead of the camera. Returns bands nearest first. */
export function projectRoad(track, cam) {
  const N = track.count;
  const camZ = wrapZ(cam.z, track.length);
  const base = Math.floor(camZ / SEGMENT_LENGTH);
  const pct = (camZ % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  let x = 0, dx = -track.segments[base % N].curve * pct * CURVE_WORLD;
  const bands = [];
  let maxy = H + 400;
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const seg = track.segments[(base + n) % N];
    const z1 = n * SEGMENT_LENGTH - pct * SEGMENT_LENGTH;
    const p1 = project(cam, x, seg.y1, z1, {});
    const p2 = project(cam, x + dx, seg.y2, z1 + SEGMENT_LENGTH, {});
    const hidden = p2.y >= maxy && p1.y >= maxy - 1;
    bands.push({ seg, n, z1, p1, p2, clipY: maxy, hidden, fog: Math.min(1, Math.pow(n / DRAW_DISTANCE, 1.7) * 1.15), x1: x, x2: x + dx });
    if (p2.y < maxy) maxy = p2.y;
    x += dx;
    dx += seg.curve * CURVE_WORLD;
  }
  return { bands, camZ, base, pct };
}

/** Screen position and scale of a world point: z along the track, xRoad in half-road units, h height above the road. */
export function projectPoint(road, cam, track, z, xRoad, h = 0) {
  let rel = wrapZ(z, track.length) - road.camZ;
  if (rel < -track.length / 2) rel += track.length;
  if (rel > track.length / 2) rel -= track.length;
  const fn = rel / SEGMENT_LENGTH + road.pct;
  const n = Math.floor(fn);
  if (n < 0 || n >= road.bands.length || rel < 60) return null;
  const b = road.bands[n];
  const f = fn - n;
  const scale = lerp(b.p1.scale, b.p2.scale, f);
  const cx = lerp(b.p1.x, b.p2.x, f);
  const cy = lerp(b.p1.y, b.p2.y, f);
  const w = lerp(b.p1.w, b.p2.w, f);
  return { x: cx + xRoad * w, y: cy - h * scale * (H / 2), scale, w, n, band: b };
}
