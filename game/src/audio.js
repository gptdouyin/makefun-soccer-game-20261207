// All sound is synthesized with WebAudio: no audio files, no network.
// The context starts on the first user gesture, so browsers allow it.
export function createAudio() {
  let ctx = null;
  let crowdGain = null;
  let crowdNodes = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.0;
      crowdGain.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') void c.resume();
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol, lowpass) {
    const c = ensure();
    if (!c) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start();
  }

  return {
    unlock,
    // A soft thump when a foot meets the ball.
    kick(power = 1) {
      tone(150 + 60 * power, 0.09, 'sine', 0.25 * power);
      noiseBurst(0.05, 0.1 * power, 900);
    },
    // A short pass tick.
    pass() {
      tone(420, 0.06, 'triangle', 0.14);
    },
    // The referee's whistle: two blasts, or one long blast for full time.
    whistle(long = false) {
      const blasts = long ? [0, 0.55, 1.1] : [0, 0.28];
      for (const w of blasts) tone(2350, 0.22, 'square', 0.055, w);
    },
    // The crowd rises when the ball crosses the line.
    cheer() {
      noiseBurst(1.4, 0.32, 1400);
      tone(523, 0.35, 'triangle', 0.1, 0.05);
      tone(659, 0.35, 'triangle', 0.1, 0.15);
      tone(784, 0.5, 'triangle', 0.12, 0.25);
    },
    // A low murmur under play, swells on a goal.
    crowd(level) {
      if (!crowdGain || !ctx) return;
      crowdGain.gain.linearRampToValueAtTime(0.015 + level * 0.05, ctx.currentTime + 0.4);
    },
    startCrowd() {
      const c = ensure();
      if (!c || crowdNodes) return;
      const len = c.sampleRate;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      src.connect(filter);
      filter.connect(crowdGain);
      src.start();
      crowdNodes = { src };
    },
  };
}
