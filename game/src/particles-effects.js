// Seeded particles and skid-mark buffer: tiered drift sparks, tyre smoke, off-road dust,
// exhaust puffs, item box shards, hit bursts, boost flames and screen-space speed lines.

import { createRng } from './random.js';
import { SEGMENT_LENGTH, wrapZ } from './track-builder.js';
import { W, H } from './track-projection.js';

const TIER_SPARK = ['', '#38d9ff', '#ff9914', '#e048ff'];

export function createEffects(seed = 1) {
  return { rng: createRng(seed * 3571 + 19), particles: [], skids: new Map(), skidOrder: [], banners: [] };
}

export function addBanner(fx, text, colour = '#fff5cc', dur = 1.6) {
  fx.banners.push({ text, colour, t: 0, dur });
}

function spawn(fx, p) {
  if (fx.particles.length >= 220) fx.particles.shift();
  fx.particles.push(p);
}

function addSkid(fx, segIdx, x) {
  let list = fx.skids.get(segIdx);
  if (!list) {
    list = []; fx.skids.set(segIdx, list); fx.skidOrder.push(segIdx);
    if (fx.skidOrder.length > 260) fx.skids.delete(fx.skidOrder.shift());
  }
  if (list.length < 6) list.push(x);
}

export function updateEffects(fx, race, dt) {
  const rng = fx.rng, L = race.track.length;
  for (const e of race.events) {
    if (e.type === 'boxBreak') {
      for (let i = 0; i < 12; i++) spawn(fx, { kind: 'shard', z: e.z, x: e.x + rng.range(-0.14, 0.14), h: rng.range(80, 240), vz: rng.range(-700, 1000), vx: rng.range(-1.3, 1.3), vh: rng.range(300, 950), size: rng.range(50, 95), col: rng.pick(['#fff299', '#ff8e2b', '#e0288f', '#fff']), life: 0, maxLife: rng.range(0.32, 0.58) });
    } else if (e.type === 'hit' || e.type === 'itemHit') {
      const k = race.karts[e.kart];
      if (k) for (let i = 0; i < 14; i++) spawn(fx, { kind: 'spark', z: k.z, x: k.x + rng.range(-0.1, 0.1), h: rng.range(110, 280), vz: rng.range(-900, 900), vx: rng.range(-1.4, 1.4), vh: rng.range(380, 1050), size: rng.range(32, 58), col: rng.pick(['#ffe03a', '#ff5412', '#fff']), life: 0, maxLife: rng.range(0.28, 0.52) });
    } else if (e.type === 'miniTurbo' || e.type === 'boostPad' || e.type === 'draft') {
      const k = race.karts[e.kart];
      if (k) {
        for (let i = 0; i < 8; i++) spawn(fx, { kind: 'flame', z: wrapZ(k.z - 80, L), x: k.x + rng.range(-0.1, 0.1), h: rng.range(55, 150), vz: -2200, vx: rng.range(-0.4, 0.4), vh: rng.range(80, 320), size: rng.range(55, 95), col: rng.pick(['#fff5b8', '#ff9914', '#ff5412']), life: 0, maxLife: rng.range(0.18, 0.36) });
        if (k.isPlayer) {
          if (e.type === 'miniTurbo') addBanner(fx, e.tier === 3 ? 'ULTRA TURBO!' : e.tier === 2 ? 'SUPER TURBO!' : 'MINI-TURBO!', TIER_SPARK[e.tier], 1.0);
          else if (e.type === 'draft') addBanner(fx, 'SLIPSTREAM!', '#7cf2ff', 1.1);
        }
      }
    } else if (e.type === 'lap') {
      const k = race.karts[e.kart];
      if (k && k.isPlayer) addBanner(fx, e.lap === race.laps - 1 ? 'FINAL LAP!' : `LAP ${e.lap + 1} / ${race.laps}`, e.lap === race.laps - 1 ? '#ffe03a' : '#fff', 1.6);
    } else if (e.type === 'startBoost') {
      const k = race.karts[e.kart];
      if (k && k.isPlayer) addBanner(fx, 'BOOST START!', '#ffe03a', 1.3);
    }
  }

  for (const k of race.karts) {
    if (k.speed < 800) continue;
    const segIdx = Math.floor(k.z / SEGMENT_LENGTH) % race.track.count;
    if (k.drift !== 0 && k.spinTime <= 0) {
      addSkid(fx, segIdx, k.x - 0.08); addSkid(fx, segIdx, k.x + 0.08);
      if (rng.chance(0.6)) for (const s of [-1, 1]) spawn(fx, { kind: 'smoke', z: wrapZ(k.z - 55, L), x: k.x + s * 0.09, h: 35, vz: k.speed * 0.25, vx: -k.drift * rng.range(0.25, 0.6), vh: rng.range(110, 230), size: rng.range(52, 84), col: 'rgba(255,248,236,0.52)', life: 0, maxLife: rng.range(0.26, 0.44) });
      if (k.driftTier > 0) {
        const sc = TIER_SPARK[k.driftTier];
        for (let i = 0; i < k.driftTier + 1; i++) spawn(fx, { kind: 'spark', z: wrapZ(k.z - 55, L), x: k.x + (i % 2 ? 0.1 : -0.1), h: 48, vz: k.speed * 0.12 - rng.range(600, 1400), vx: -k.drift * rng.range(0.45, 1.3) + rng.range(-0.25, 0.25), vh: rng.range(240, 620), size: rng.range(24, 42 + k.driftTier * 7), col: i === 0 ? '#fff' : sc, life: 0, maxLife: rng.range(0.16, 0.3) });
      }
    } else if (k.offroad && rng.chance(0.5)) {
      spawn(fx, { kind: 'smoke', z: wrapZ(k.z - 50, L), x: k.x + rng.range(-0.1, 0.1), h: 32, vz: k.speed * 0.2, vx: rng.range(-0.35, 0.35), vh: rng.range(130, 290), size: rng.range(55, 92), col: 'rgba(218,186,128,0.6)', life: 0, maxLife: rng.range(0.28, 0.45) });
    } else if (k.boostTime > 0 && rng.chance(0.7)) {
      spawn(fx, { kind: 'flame', z: wrapZ(k.z - 80, L), x: k.x + rng.range(-0.07, 0.07), h: 65, vz: k.speed * 0.1, vx: rng.range(-0.18, 0.18), vh: rng.range(40, 170), size: rng.range(55, 95), col: rng.pick(['#fff5b8', '#ff9914', '#ff5412']), life: 0, maxLife: rng.range(0.14, 0.26) });
    } else if (rng.chance(0.12)) {
      spawn(fx, { kind: 'smoke', z: wrapZ(k.z - 75, L), x: k.x + rng.range(-0.06, 0.06), h: 60, vz: k.speed * 0.3, vx: rng.range(-0.14, 0.14), vh: rng.range(80, 170), size: rng.range(38, 64), col: 'rgba(255,245,230,0.34)', life: 0, maxLife: rng.range(0.22, 0.38) });
    }
  }

  for (const it of race.items) {
    if (it.type === 'lantern' && rng.chance(0.85)) spawn(fx, { kind: 'flame', z: wrapZ(it.z - 60, L), x: it.x + rng.range(-0.04, 0.04), h: 170, vz: 0, vx: rng.range(-0.16, 0.16), vh: rng.range(-30, 90), size: rng.range(58, 96), col: rng.pick(['#fff5b8', '#ff5b7f', '#ff9914']), life: 0, maxLife: rng.range(0.18, 0.32) });
  }

  for (const p of fx.particles) {
    p.life += dt; p.z = wrapZ(p.z + p.vz * dt, L); p.x += p.vx * dt; p.h = Math.max(10, p.h + p.vh * dt);
    if (p.kind === 'spark' || p.kind === 'shard') p.vh -= 2300 * dt;
  }
  fx.particles = fx.particles.filter((p) => p.life < p.maxLife);
  for (const b of fx.banners) b.t += dt;
  fx.banners = fx.banners.filter((b) => b.t < b.dur);
}

export function drawParticle(ctx, p, pt) {
  const s = p.size * pt.scale * 640;
  if (s < 1.5 || pt.x + s < -20 || pt.x - s > 1300) return;
  const t = p.life / p.maxLife;
  ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t);
  if (p.kind === 'smoke') {
    ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(pt.x, pt.y, s * (0.45 + t * 0.55), 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'spark') {
    ctx.strokeStyle = p.col; ctx.lineWidth = Math.max(1.5, s * 0.22); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x - p.vx * s * 0.85, pt.y + s * 0.45); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(pt.x, pt.y, s * 0.18, 0, Math.PI * 2); ctx.fill();
  } else if (p.kind === 'flame') {
    ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(pt.x, pt.y, s * 0.46 * (1 - t * 0.5), 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = p.col; ctx.translate(pt.x, pt.y); ctx.rotate(t * 7); ctx.fillRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6);
  }
  ctx.restore();
}

export function drawSpeedLines(ctx, intensity, time) {
  if (intensity <= 0.05) return;
  ctx.save();
  const cx = W / 2, cy = H * 0.44;
  ctx.strokeStyle = `rgba(255,248,215,${Math.min(0.6, intensity * 0.52)})`;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + Math.sin(i * 7.3) * 0.1;
    const r0 = 330 + ((time * 9 + i * 0.37) % 1) * 180;
    const r1 = r0 + 170 + intensity * 130;
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke();
  }
  ctx.restore();
}
