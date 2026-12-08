// sound.js — tiny WebAudio stadium: whistle, kick thump, post clang and a crowd that
// murmurs through the match and roars when the ball crosses the line. No audio files.

export function createSound() {
  let ctx = null, master = null, crowdGain = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
      // Crowd bed: filtered noise, kept low until a goal swells it.
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = last * 0.96 + (Math.random() * 2 - 1) * 0.04; data[i] = last * 3; }
      const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
      const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 900;
      crowdGain = ctx.createGain(); crowdGain.gain.value = 0.05;
      src.connect(filter).connect(crowdGain).connect(master);
      src.start();
      return true;
    } catch { return false; }
  }

  function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null) {
    if (muted || !ensure()) return;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(master); osc.start(); osc.stop(ctx.currentTime + dur);
  }

  return {
    unlock: ensure,
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; },
    kick(power = 0.5) { tone(120 + power * 60, 0.12, 'sine', 0.25, 55); },
    pass() { tone(160, 0.08, 'sine', 0.14, 80); },
    whistle(long = false) {
      if (muted || !ensure()) return;
      for (let i = 0; i < (long ? 3 : 1); i++) {
        setTimeout(() => tone(2350, long ? 0.34 : 0.22, 'square', 0.045, 2250), i * 380);
      }
    },
    post() { tone(1180, 0.5, 'triangle', 0.16, 1140); },
    save() { tone(300, 0.15, 'sine', 0.18, 140); },
    goalRoar() {
      if (muted || !ensure()) return;
      const t = ctx.currentTime;
      crowdGain.gain.cancelScheduledValues(t);
      crowdGain.gain.setValueAtTime(0.5, t);
      crowdGain.gain.exponentialRampToValueAtTime(0.06, t + 3.4);
      tone(523, 0.5, 'triangle', 0.08); tone(659, 0.5, 'triangle', 0.08);
      setTimeout(() => tone(784, 0.7, 'triangle', 0.09), 160);
    },
    crowdSwell(amount) {
      if (!ctx || muted) return;
      crowdGain.gain.setTargetAtTime(0.05 + amount * 0.1, ctx.currentTime, 0.4);
    },
  };
}
