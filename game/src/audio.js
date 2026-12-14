// Synthesized sound: no audio files, everything is Web Audio oscillators and
// filtered noise — splash, reel clicks, the parry chime, a catch arpeggio,
// line-creak warnings and a soft wave bed under it all.
export function createAudio() {
  let ctx = null, master = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startWaves();
    return true;
  }
  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, delay = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq;
    const gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t);
  }
  function startWaves() {
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
    const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    const gain = ctx.createGain(); gain.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain); lfoGain.connect(gain.gain);
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(); lfo.start();
  }
  const cues = {
    cast: () => { noise(0.35, 0.12, 2400); tone(660, 0.3, 'sine', 0.05, 1180); },
    splash: () => { noise(0.4, 0.3, 1100); tone(220, 0.25, 'sine', 0.08, 90); },
    bite: () => { tone(180, 0.18, 'square', 0.14, 90); noise(0.25, 0.2, 900); tone(880, 0.12, 'triangle', 0.12, null, 0.05); },
    telegraph: () => { tone(1240, 0.1, 'square', 0.07); tone(1240, 0.1, 'square', 0.07, null, 0.14); },
    dash: () => noise(0.35, 0.22, 700),
    parry: () => { tone(1560, 0.35, 'triangle', 0.22, 2340); tone(780, 0.2, 'sine', 0.16, 1560, 0.02); noise(0.2, 0.15, 3200); },
    reel: () => tone(1900 + Math.random() * 500, 0.03, 'square', 0.025),
    creak: () => tone(90 + Math.random() * 60, 0.16, 'sawtooth', 0.06, 60),
    sting: () => tone(980, 0.25, 'sawtooth', 0.1, 320),
    bump: () => { tone(140, 0.15, 'sine', 0.16, 80); noise(0.12, 0.1, 600); },
    boost: () => tone(520, 0.3, 'sine', 0.09, 1040),
    upgrade: () => { tone(660, 0.14, 'triangle', 0.16); tone(990, 0.2, 'triangle', 0.16, null, 0.09); },
    snap: () => { tone(1400, 0.12, 'square', 0.12, 300); noise(0.3, 0.14, 1600); tone(196, 0.5, 'triangle', 0.12, 147, 0.15); },
    catch: (e) => {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.18, null, i * 0.09));
      if (e && e.shiny) [1568, 2093].forEach((f, i) => tone(f, 0.4, 'sine', 0.14, null, 0.36 + i * 0.1));
      noise(0.45, 0.18, 1000);
    },
  };
  return {
    unlock: ensure,
    play(events) { for (const e of events) if (cues[e.kind]) cues[e.kind](e); },
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; },
    get muted() { return muted; },
  };
}
