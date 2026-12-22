# saffron-corniche

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/ansunchiang/saffron-corniche/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/ansunchiang/saffron-corniche/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

Saffron Corniche is a golden-hour Mediterranean coastal arcade kart racer built with pure Canvas 2D pseudo-3D projection and synthesized Web Audio, with zero external assets or dependencies. Race six distinct drivers across three coastal circuits with discoverable shortcuts, three-tier drift mini-turbos, comeback items, and a three-race Grand Prix cup.

## Run it

```sh
node serve.ts
```

Then open `http://localhost:8080` in desktop Chrome.

## Controls

| Key | Action |
| --- | --- |
| `ArrowUp` / `W` | Accelerate (hold on `1` during countdown for Start Boost) |
| `ArrowDown` / `S` | Brake / Reverse (hold while firing Zest Orb to throw behind) |
| `ArrowLeft` / `A`, `ArrowRight` / `D` | Steer & counter-steer while drifting |
| `Space` / `Shift` | Hop & Drift (Blue → Orange → Purple mini-turbo tiers) |
| `E` / `X` / `Ctrl` | Use held item |
| `Enter` / `Space` | Confirm in menus |
| `Esc` | Pause / Resume |
| `R` | Restart race |
| `M` | Mute / Unmute audio |

Mouse clicks also work on every menu screen.

## DESIGN

- **Theme & Palette**: Sun-drenched coastal cliff terraces at golden hour — warm saffron, coral, and terracotta stone contrasting with deep turquoise sea, sailboats, a striped headland lighthouse, bougainvillea, and stacked whitewashed villages.
- **Camera & Rendering**: Behind-the-kart chase camera with custom Canvas 2D scanline road projection (`track-projection.js`, `road-render.js`, `race-render.js`), hills/crests with proper sprite clipping, banked corner roll, dynamic boost FOV with radial speed lines, parallax sea/village backdrops (`scenery-parallax.js`), and pre-rendered 2× procedural sprites (`kart-sprites.js`, `roadside-sprites.js`).
- **Handling & Drift Tiers**: Fixed-step 60 Hz deterministic simulation (`kart-physics.js`) with start-boost rev timing, speed-sensitive steering, off-road drag, forgiving wall bounces, slipstream drafting, glowing boost pads, and a 3-tier hop-and-drift charge system (Blue → Orange → Purple sparks, tyre smoke, skid marks, and scaled mini-turbos). Hits spin the kart once (360°) with circling dizzy stars followed by brief invulnerability flicker.
- **Items & Comeback Weighting**: Rotating glowing item boxes trigger a HUD roulette for 4 readable items (`items-powerups.js`): **Zest Orb** (bounces off walls), **Oil Amphora** (dropped behind), **Espresso Rocket** (straight-line surge), and **Comet Lantern** (homes on rivals ahead with incoming alert). Leaders mostly roll defensive items while trailing karts roll boosts and homing lanterns.
- **Tracks & Discoverable Shortcuts**: Three 3-lap circuits (`track-data.js`, `track-builder.js`) playable in Grand Prix, Single Race, or Time Trial:
  1. **Saffron Corniche** — cliffside coastal sweepers, headland rock tunnel, and the **Stepped Alley** shortcut.
  2. **Lantern Harbour** — quayside fish-market lanes, striped awnings, and the **Fishermen's Pier** wooden plank shortcut.
  3. **Olive Terrace Switchbacks** — steep terraced hairpins, crests and drops, and the **Olive-Press Yard** gravel shortcut.
- **Karts & AI**: Six distinct colour-coded drivers (`kart-roster.js`) with unique helmet silhouettes and stat bars (Speed, Accel, Handling, Weight). AI drivers (`rival-ai.js`) follow racing lines, drift bends for mini-turbos, dodge hazards, occasionally take shortcuts, use items by personality, and apply gentle rubber-banding.
- **HUD & Audio**: High-contrast position badge, item slot, lap counter, race clock, circuit minimap with coloured kart dots and shortcut highlight, and arc speedometer with drift tier pips (`hud-minimap.js`). Pure Web Audio API synthesis (`audio-synth.js`) unlocks after first user gesture for engine pitch, tyre screech, boost whoosh, SFX, and per-track synth music loops.

---

<sub>Entered on [make.fun](https://make.fun/?ref=m3asd97g&utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
