// Upheaval's voice: every sound is synthesised here with the Web Audio API from oscillators and noise,
// so the game ships no audio files and nothing is borrowed. Browsers need a gesture first, so the loop
// unlocks the context on the first key or click.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();
      master = ctx.createGain();
      master.gain.value = 0.3;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, duration, { type = 'sine', volume = 0.2, slide = null, delay = 0 } = {}) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const start = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(24, slide), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  function noise(duration, { volume = 0.2, cutoff = 1200, delay = 0 } = {}) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const start = c.currentTime + delay;
    const length = Math.max(1, Math.floor(c.sampleRate * duration));
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = c.createBufferSource();
    source.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = c.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  return {
    unlock: ensure,
    get muted() {
      return muted;
    },
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.3;
      return muted;
    },
    dig() {
      noise(0.07, { volume: 0.22, cutoff: 900 });
      tone(96, 0.05, { type: 'triangle', volume: 0.1 });
    },
    place() {
      tone(240, 0.06, { type: 'square', volume: 0.05, slide: 170 });
      noise(0.03, { volume: 0.1, cutoff: 2400 });
    },
    jump() {
      tone(300, 0.13, { type: 'sine', volume: 0.07, slide: 540 });
    },
    land() {
      noise(0.06, { volume: 0.13, cutoff: 420 });
    },
    flip() {
      tone(150, 0.34, { type: 'sine', volume: 0.14, slide: 780 });
      tone(90, 0.38, { type: 'triangle', volume: 0.09, slide: 44 });
      noise(0.28, { volume: 0.09, cutoff: 700 });
    },
    shard() {
      [880, 1174.7, 1568, 2093].forEach((freq, i) => {
        tone(freq, 0.22, { type: 'triangle', volume: 0.095, delay: i * 0.055 });
      });
    },
    win() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, i) => {
        tone(freq, 0.5, { type: 'sine', volume: 0.1, delay: i * 0.11 });
      });
      tone(130.81, 0.9, { type: 'triangle', volume: 0.09, delay: 0.06 });
    },
    lose() {
      [330, 262, 196, 147].forEach((freq, i) => {
        tone(freq, 0.36, { type: 'sawtooth', volume: 0.055, delay: i * 0.15 });
      });
      noise(0.5, { volume: 0.12, cutoff: 380 });
    },
  };
}
