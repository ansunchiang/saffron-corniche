// The six drivers and their karts: name, colours, helmet style and the four stats (1..5) shown as
// bars on the kart select screen. Pure data plus the conversion of stats into physics numbers.

export const DRIVERS = [
  { name: 'Sola Zaffra', kart: 'Saffron Comet', body: '#f5b40f', dark: '#b86e00', trim: '#fff1b8', suit: '#7a3b12', helmet: 'stripe', number: 1,
    stats: { speed: 3, accel: 3, handling: 3, weight: 3 } },
  { name: 'Teo Cobalto', kart: 'Cobalt Arrow', body: '#2459d6', dark: '#11307d', trim: '#bcd3ff', suit: '#1b2440', helmet: 'fin', number: 2,
    stats: { speed: 5, accel: 2, handling: 2, weight: 3 } },
  { name: 'Bella Buganvilla', kart: 'Bougainvillea', body: '#d8268f', dark: '#86104f', trim: '#ffc4e6', suit: '#4b1238', helmet: 'ponytail', number: 3,
    stats: { speed: 2, accel: 5, handling: 3, weight: 2 } },
  { name: 'Oli Verdi', kart: 'Olive Sprint', body: '#6f9a1c', dark: '#3d5a0b', trim: '#e3f2a6', suit: '#2f3a14', helmet: 'leaf', number: 4,
    stats: { speed: 3, accel: 3, handling: 5, weight: 1 } },
  { name: 'Rocco Terra', kart: 'Terracotta Tank', body: '#d0472b', dark: '#7d2212', trim: '#ffd0b8', suit: '#3d1a12', helmet: 'big', number: 5,
    stats: { speed: 4, accel: 2, handling: 2, weight: 5 } },
  { name: 'Marina Vetro', kart: 'Sea-Glass Skiff', body: '#2fc4b4', dark: '#137a70', trim: '#d4fff8', suit: '#123d3a', helmet: 'goggles', number: 6,
    stats: { speed: 3, accel: 4, handling: 4, weight: 2 } },
];

/** AI personalities, one per driver index: skill scales top speed, the rest shape decisions. */
export const PERSONALITIES = [
  { skill: 0.965, aggression: 0.5, lineBias: 0.0, shortcutChance: 0.35, driftSkill: 0.7 },
  { skill: 0.975, aggression: 0.7, lineBias: 0.1, shortcutChance: 0.2, driftSkill: 0.6 },
  { skill: 0.955, aggression: 0.9, lineBias: -0.1, shortcutChance: 0.5, driftSkill: 0.8 },
  { skill: 0.96, aggression: 0.3, lineBias: 0.05, shortcutChance: 0.6, driftSkill: 0.95 },
  { skill: 0.97, aggression: 0.8, lineBias: -0.05, shortcutChance: 0.15, driftSkill: 0.5 },
  { skill: 0.958, aggression: 0.4, lineBias: 0.12, shortcutChance: 0.45, driftSkill: 0.85 },
];

/** Converts 1..5 stat bars into the numbers kart-physics uses. */
export function physicsStats(stats) {
  return {
    maxSpeed: 10300 + 260 * stats.speed,      // world units per second (55 segments/s at about 11000)
    accel: 3900 + 700 * stats.accel,          // units/s^2 from rest
    steer: 1.75 + 0.17 * stats.handling,      // road half-widths per second at full lock
    weight: 0.7 + 0.15 * stats.weight,        // bump mass
  };
}
