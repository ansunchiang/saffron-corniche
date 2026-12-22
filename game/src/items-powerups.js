// Item boxes, roulette, comeback-weighted rolls, and the four active power-ups.
import { applyBoost, hitKart, trackGap, KART_HALF, DT } from './kart-physics.js';
import { weightedPick, clamp } from './random.js';
import { wrapZ } from './track-builder.js';

export const ITEMS = {
  orb: { name: 'Zest Orb', colour: '#ffd21f', hint: 'Throw: bounces off walls' },
  oil: { name: 'Oil Amphora', colour: '#c45a2a', hint: 'Drop behind: rivals skid' },
  espresso: { name: 'Espresso Rocket', colour: '#ff7a1a', hint: 'Straight-line surge' },
  lantern: { name: 'Comet Lantern', colour: '#ff4f6d', hint: 'Homes on a kart ahead' },
};
export const ITEM_KEYS = Object.keys(ITEMS), ROULETTE_TIME = 1.1, BOX_RESPAWN = 2.5;
const WEIGHTS_FRONT = { orb: 4, oil: 5, espresso: 1, lantern: 0 }, WEIGHTS_BACK = { orb: 1.5, oil: 0.5, espresso: 4, lantern: 4 };

export function itemWeights(pos, count) {
  const t = count > 1 ? (pos - 1) / (count - 1) : 0, w = {};
  for (const k of ITEM_KEYS) w[k] = WEIGHTS_FRONT[k] + (WEIGHTS_BACK[k] - WEIGHTS_FRONT[k]) * t;
  if (pos === 1) w.lantern = 0;
  return w;
}

export const rollItem = (rng, pos, count) => weightedPick(rng, itemWeights(pos, count));

export function collectItemBoxes(race) {
  for (const box of race.boxes) {
    if (box.respawn > 0) { box.respawn -= DT; continue; }
    for (const k of race.karts) {
      if (Math.abs(trackGap(k.z, box.z, race.track.length)) > 170 || Math.abs(k.x - box.x) > 0.17 + KART_HALF) continue;
      box.respawn = BOX_RESPAWN; race.events.push({ type: 'boxBreak', kart: k.id, z: box.z, x: box.x });
      if (!k.item && k.roulette <= 0) { k.roulette = ROULETTE_TIME; k.pendingItem = rollItem(race.rng, k.position, race.karts.length); race.events.push({ type: 'pickup', kart: k.id }); }
      break;
    }
  }
  for (const k of race.karts) {
    if (k.roulette > 0) {
      k.roulette -= DT;
      if (k.roulette <= 0) { k.roulette = 0; k.item = k.pendingItem; k.pendingItem = null; k.itemHeld = 0; race.events.push({ type: 'itemReady', kart: k.id, item: k.item }); }
    } else if (k.item) k.itemHeld += DT;
  }
}

export function lanternTarget(race, k) {
  if (k.position <= 1) return null;
  const reach = 1 + Math.floor(((k.position - 1) / (race.karts.length - 1)) * 2.2);
  return race.karts.find((o) => o.position === Math.max(1, k.position - reach)) || null;
}

export function useItem(race, k, backwards = false) {
  if (!k.item || k.roulette > 0 || k.spinTime > 0) return false;
  const item = k.item, L = race.track.length; k.item = null;
  if (item === 'orb') {
    const speed = backwards ? Math.min(-4000, k.speed - 9000) : Math.max(16500, k.speed + 6000);
    race.items.push({ type: 'orb', z: wrapZ(k.z + (backwards ? -320 : 320), L), x: k.x, vx: clamp(k.steerVis, -1, 1) * 0.7 + (k.x > 0 ? -0.15 : 0.15), speed, ttl: 5, owner: k.id, grace: 0.3, spin: 0 });
  } else if (item === 'oil') {
    race.items.push({ type: 'oil', z: wrapZ(k.z - 380, L), x: k.x, vx: 0, speed: 0, ttl: 30, owner: k.id, grace: 0.6, spin: 0 });
  } else if (item === 'espresso') applyBoost(k, 'espresso');
  else if (item === 'lantern') {
    const target = lanternTarget(race, k), back = (k.position - 1) / (race.karts.length - 1);
    race.items.push({ type: 'lantern', z: wrapZ(k.z + 300, L), x: k.x, vx: 0, speed: 15500 + 3500 * back, ttl: 9, owner: k.id, grace: 0.4, target: target ? target.id : -1, spin: 0 });
  }
  race.events.push({ type: 'itemUse', kart: k.id, item, backwards });
  return true;
}

export function stepItems(race) {
  const L = race.track.length, ev = race.events;
  for (const it of race.items) {
    it.ttl -= DT; it.grace -= DT; it.spin += DT;
    if (it.type === 'orb') {
      it.z = wrapZ(it.z + it.speed * DT, L); it.x += it.vx * DT;
      const seg = race.track.segAt(it.z);
      const right = (seg.sc && seg.sc.side > 0 && seg.sc.phase === 'lane' ? (it.x > 1.47 ? seg.wallR : 1.47) : seg.wallR) - 0.1;
      const left = -(seg.sc && seg.sc.side < 0 && seg.sc.phase === 'lane' ? (it.x < -1.47 ? seg.wallL : 1.47) : seg.wallL) + 0.1;
      if (it.x > right) { it.x = right; it.vx = -Math.abs(it.vx || 0.6); ev.push({ type: 'bounce', z: it.z, x: it.x }); }
      if (it.x < left) { it.x = left; it.vx = Math.abs(it.vx || 0.6); ev.push({ type: 'bounce', z: it.z, x: it.x }); }
    } else if (it.type === 'lantern') {
      const target = race.karts[it.target]; let wantX = 0, rate = 0.5;
      if (target && !target.finished) {
        const gap = trackGap(it.z, target.z, L); wantX = target.x; rate = gap < 2600 && gap > -200 ? 1.35 : 0.55;
        target.warned = Math.max(target.warned || 0, gap > 0 ? 0.15 : 0); target.warnGap = gap;
        if (gap < -400) it.ttl = Math.min(it.ttl, 0.6);
      }
      it.x += clamp(wantX - it.x, -rate * DT, rate * DT); it.z = wrapZ(it.z + it.speed * DT, L);
    }
    if (it.grace > 0) continue;
    for (const k of race.karts) {
      if (it.owner === k.id && it.grace > -0.2) continue;
      if (Math.abs(trackGap(it.z, k.z, L)) > (it.type === 'oil' ? 200 : 190) || Math.abs(it.x - k.x) > (it.type === 'oil' ? 0.17 : 0.13) + KART_HALF) continue;
      if (hitKart(k, ev, it.type) || it.type !== 'oil') { it.ttl = 0; ev.push({ type: 'itemHit', kart: k.id, item: it.type, z: it.z, x: it.x, owner: it.owner }); }
      break;
    }
  }
  for (const a of race.items) {
    if (a.ttl <= 0 || a.type === 'oil') continue;
    for (const b of race.items) {
      if (b === a || b.ttl <= 0) continue;
      if (Math.abs(trackGap(a.z, b.z, L)) < 160 && Math.abs(a.x - b.x) < 0.2 && (b.type === 'oil' || b.type === 'orb')) { a.ttl = 0; b.ttl = 0; ev.push({ type: 'itemClash', z: a.z, x: a.x }); }
    }
  }
  race.items = race.items.filter((it) => it.ttl > 0);
  for (const k of race.karts) k.warned = Math.max(0, (k.warned || 0) - DT);
}
