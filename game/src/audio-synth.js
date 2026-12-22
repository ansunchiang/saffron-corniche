// Original Web Audio synthesizer (zero audio files): speed-reactive engine tone, drift tyre
// screech, boost whoosh, countdown/item/hit/lap/finish SFX, and upbeat synth music loops per track.

const MEL = [
  [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 659, 0, 587, 0],
  [440, 523, 587, 659, 587, 523, 494, 440, 392, 440, 523, 587, 659, 587, 523, 0],
  [587, 659, 740, 880, 988, 880, 740, 659, 587, 740, 880, 740, 659, 587, 494, 0],
  [523, 659, 784, 1047, 880, 784, 659, 587, 440, 523, 659, 784, 659, 587, 523, 0],
];
const BAS = [
  [131, 131, 165, 165, 175, 175, 196, 147],
  [110, 110, 131, 131, 147, 147, 165, 131],
  [147, 147, 185, 185, 196, 196, 220, 165],
  [131, 165, 196, 165, 175, 147, 196, 131],
];

export function createAudio() {
  let ctx = null, master = null, engOsc = null, engGain = null, scrGain = null, scrFilt = null, noise = null;
  let muted = false, unlocked = false, track = 3, step = 0, acc = 0;

  function unlock() {
    if (unlocked) { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.34; master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      engOsc = ctx.createOscillator(); engOsc.type = 'sawtooth'; engOsc.frequency.value = 65;
      const ef = ctx.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 340;
      engGain = ctx.createGain(); engGain.gain.value = 0;
      engOsc.connect(ef).connect(engGain).connect(master); engOsc.start();
      const ns = ctx.createBufferSource(); ns.buffer = noise; ns.loop = true;
      scrFilt = ctx.createBiquadFilter(); scrFilt.type = 'bandpass'; scrFilt.frequency.value = 1750; scrFilt.Q.value = 4.5;
      scrGain = ctx.createGain(); scrGain.gain.value = 0;
      ns.connect(scrFilt).connect(scrGain).connect(master); ns.start();
      unlocked = true;
    } catch { ctx = null; }
  }

  function tone(f, dur, type = 'triangle', vol = 0.24, to = null, delay = 0) {
    if (!ctx || muted || !f) return;
    const t0 = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function whoosh(dur = 0.35, vol = 0.26) {
    if (!ctx || muted || !noise) return;
    const t0 = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass';
    f.frequency.setValueAtTime(360, t0); f.frequency.exponentialRampToValueAtTime(2400, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    s.connect(f).connect(g).connect(master); s.start(t0); s.stop(t0 + dur + 0.02);
  }

  function setMuted(m) {
    muted = !!m;
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.34, ctx.currentTime, 0.03);
  }

  function update(dt, race, focus, screen) {
    if (!ctx) return;
    const now = ctx.currentTime, racing = screen === 'race' && race && focus && race.phase !== 'done';
    if (racing) {
      const r = Math.min(1.5, Math.max(0, focus.speed / focus.stats.maxSpeed));
      const p = 58 + r * 145 + (focus.drift ? 16 : 0) + (focus.boostTime > 0 ? 35 : 0) + (race.phase === 'countdown' && focus.revHeld ? 45 : 0);
      engOsc.frequency.setTargetAtTime(p, now, 0.04);
      engGain.gain.setTargetAtTime(0.11 + r * 0.08, now, 0.05);
      scrGain.gain.setTargetAtTime(focus.drift && focus.speed > 2500 && focus.spinTime <= 0 ? 0.14 : 0, now, 0.04);
      scrFilt.frequency.setTargetAtTime(1600 + focus.driftTier * 320, now, 0.05);
    } else {
      engGain.gain.setTargetAtTime(0, now, 0.06); scrGain.gain.setTargetAtTime(0, now, 0.06);
    }
    if (!muted && screen !== 'pause') {
      const tempo = screen === 'race' ? 0.145 : 0.19;
      acc += dt;
      if (acc >= tempo) {
        acc -= tempo;
        const m = MEL[track % 4][step % 16];
        if (m) tone(m, tempo * 0.85, 'square', 0.075);
        if (step % 2 === 0) tone(BAS[track % 4][(step / 2) % 8], tempo * 1.6, 'triangle', 0.11);
        step = (step + 1) % 16;
      }
    }
  }

  function handleEvents(events, pid) {
    if (!ctx || muted) return;
    for (const e of events) {
      const mine = e.kart === pid;
      if (e.type === 'countdown') { if (e.n > 0) tone(440, 0.18, 'square', 0.24); else { tone(659, 0.35, 'square', 0.26); tone(880, 0.42, 'triangle', 0.24, null, 0.04); } }
      else if (mine && (e.type === 'miniTurbo' || e.type === 'boostPad' || e.type === 'draft' || e.type === 'startBoost')) { whoosh(0.38, 0.26); tone(520 + (e.tier || 1) * 120, 0.24, 'sawtooth', 0.14, 980); }
      else if (mine && e.type === 'pickup') { tone(587, 0.1, 'triangle', 0.22); tone(880, 0.14, 'triangle', 0.22, null, 0.07); }
      else if (mine && e.type === 'itemReady') { tone(784, 0.12, 'square', 0.18); tone(1047, 0.2, 'square', 0.2, null, 0.09); }
      else if (mine && e.type === 'itemUse') { if (e.item === 'espresso') whoosh(0.5, 0.3); else tone(520, 0.18, 'triangle', 0.22, 240); }
      else if (mine && e.type === 'hit') tone(460, 0.48, 'sawtooth', 0.24, 110);
      else if (mine && e.type === 'hop') tone(240, 0.08, 'triangle', 0.14, 380);
      else if (mine && e.type === 'tierUp') tone(520 + e.tier * 170, 0.11, 'sine', 0.16);
      else if (mine && e.type === 'wall') tone(140, 0.12, 'square', 0.16, 70);
      else if (mine && e.type === 'lap') { tone(523, 0.12, 'square', 0.2); tone(659, 0.12, 'square', 0.2, null, 0.1); tone(784, 0.22, 'square', 0.22, null, 0.2); }
      else if (mine && e.type === 'finish') [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'square', 0.22, null, i * 0.11));
    }
  }

  return { unlock, setMuted, toggleMute: () => { setMuted(!muted); return muted; }, isMuted: () => muted, setMusic: (i) => { track = i; }, uiBlip: (c = false) => tone(c ? 784 : 520, c ? 0.12 : 0.06, 'triangle', 0.18, c ? 1047 : 620), update, handleEvents };
}
