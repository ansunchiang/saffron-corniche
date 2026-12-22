// Full pseudo-3D race frame renderer: applies camera roll & bump shake, draws the parallax
// backdrop, paints the road back-to-front with walls, tunnel rings, roadside sprites, overhead
// banners, item boxes, items, karts and particles sorted cleanly into each depth band.

import { projectRoad, projectPoint, W, H } from './track-projection.js';
import { setHaze, drawRoadSurface, drawRoadWalls, drawTunnelRing } from './road-render.js';
import { drawBackdrop } from './scenery-parallax.js';
import { drawSceneSprite, drawOverhead } from './roadside-sprites.js';
import { drawKart, drawItemBox, drawWorldItem } from './kart-sprites.js';
import { drawParticle, drawSpeedLines } from './particles-effects.js';

export function renderRaceWorld(ctx, race, cam, fx, time) {
  const track = race.track;
  setHaze(track.def.palette.haze);

  ctx.save();
  // Camera roll into banked corners + brief hit shake
  const sx = cam.shake > 0 ? Math.sin(time * 73) * cam.shake * 14 : 0;
  const sy = cam.shake > 0 ? Math.cos(time * 59) * cam.shake * 10 : 0;
  ctx.translate(W / 2 + sx, H / 2 + sy);
  ctx.rotate(cam.roll);
  ctx.translate(-W / 2, -H / 2);

  drawBackdrop(ctx, track, cam, time);

  const road = projectRoad(track, cam);
  const bands = road.bands;

  // Bucket dynamic entities into their depth band for clean painter's-algorithm occlusion
  const dynamic = new Map();
  const addDyn = (n, entry) => {
    let arr = dynamic.get(n);
    if (!arr) { arr = []; dynamic.set(n, arr); }
    arr.push(entry);
  };

  for (let i = 0; i < race.boxes.length; i++) {
    const b = race.boxes[i];
    if (b.respawn > 0) continue;
    const pt = projectPoint(road, cam, track, b.z, b.x, 0);
    if (pt) addDyn(pt.n, { kind: 'box', pt, index: i, z: pt.n + (pt.band ? 0 : 0) });
  }
  for (const it of race.items) {
    const pt = projectPoint(road, cam, track, it.z, it.x, 0);
    if (pt) addDyn(pt.n, { kind: 'item', pt, it });
  }
  for (const k of race.karts) {
    const pt = projectPoint(road, cam, track, k.z, k.x, 0);
    if (pt) addDyn(pt.n, { kind: 'kart', pt, k });
  }
  if (fx) {
    for (const p of fx.particles) {
      const pt = projectPoint(road, cam, track, p.z, p.x, p.h);
      if (pt) addDyn(pt.n, { kind: 'particle', pt, p });
    }
  }

  // Paint back to front
  for (let n = bands.length - 1; n >= 0; n--) {
    const b = bands[n];
    const seg = b.seg;

    if (!b.hidden) {
      drawRoadSurface(ctx, b, track, time, fx ? fx.skids : null);
      drawRoadWalls(ctx, b);
    }

    // Clip sprites and entities to the hill crest in front of this band
    const hasSprites = seg.sprites.length > 0;
    const dynList = dynamic.get(n);
    const isTunnel = seg.tunnel;

    if (hasSprites || dynList || isTunnel) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(-300, -400, W + 600, b.clipY + 400);
      ctx.clip();

      if (hasSprites) {
        const fogAlpha = Math.max(0.2, 1 - b.fog * 0.72);
        for (const s of seg.sprites) {
          if (s.k === 'finishBanner' || s.k === 'garland') {
            drawOverhead(ctx, s.k, b, time);
          } else {
            const pt = { x: b.p1.x + s.x * b.p1.w, y: b.p1.y, scale: b.p1.scale };
            drawSceneSprite(ctx, s, pt, fogAlpha);
          }
        }
      }

      if (dynList) {
        // Draw back-to-front inside the same band using scale (smaller scale = further away)
        dynList.sort((a, c) => a.pt.scale - c.pt.scale);
        for (const d of dynList) {
          if (d.kind === 'box') drawItemBox(ctx, d.pt, time, d.index);
          else if (d.kind === 'item') drawWorldItem(ctx, d.it, d.pt, time);
          else if (d.kind === 'kart') drawKart(ctx, d.k, d.pt, time);
          else if (d.kind === 'particle') drawParticle(ctx, d.p, d.pt);
        }
      }

      if (isTunnel) {
        const prevSeg = track.segments[(seg.i - 1 + track.count) % track.count];
        drawTunnelRing(ctx, b, !prevSeg.tunnel);
      }

      ctx.restore();
    }
  }

  ctx.restore();

  // Screen-space boost speed lines & subtle warm golden vignette
  const focus = race.player || race.karts[0];
  if (focus) {
    const boostInt = focus.boostTime > 0 ? Math.min(1, 0.55 + focus.boostTime * 0.4) : Math.max(0, (focus.speed / focus.stats.maxSpeed - 0.96) * 2.5);
    drawSpeedLines(ctx, boostInt, time);
  }
}
