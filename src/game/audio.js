/**
 * Web Audio procedural sound synthesizer (zero external audio files).
 * Includes clean dispose() so restarting does not leak AudioContext instances.
 */
export function createAudioSystem(world) {
  let audioCtx = null;
  let masterGain = null;
  const pendingTimers = new Set();

  function ensureAudio() {
    if (audioCtx) {
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return audioCtx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = world.muted ? 0 : 0.55;
      masterGain.connect(audioCtx.destination);
    } catch {
      audioCtx = null;
    }
    return audioCtx;
  }

  function setMuted(muted) {
    world.muted = !!muted;
    if (masterGain) masterGain.gain.value = world.muted ? 0 : 0.55;
  }

  function sfxTone(freq, duration, type, vol, freqEnd) {
    const ctx = ensureAudio();
    if (!ctx || !masterGain) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), ctx.currentTime + duration);
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(vol != null ? vol : 0.3, ctx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  function sfxNoise(duration, vol, filterFreq) {
    const ctx = ensureAudio();
    if (!ctx || !masterGain) return;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol != null ? vol : 0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    if (filterFreq) {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = filterFreq;
      noise.connect(filter);
      filter.connect(gain);
    } else {
      noise.connect(gain);
    }
    gain.connect(masterGain);
    noise.start();
  }

  function sfxChord(freqs, duration, type, vol) {
    freqs.forEach((f, i) => {
      const id = setTimeout(() => {
        pendingTimers.delete(id);
        sfxTone(f, duration, type, vol);
      }, i * 55);
      pendingTimers.add(id);
    });
  }

  const SFX = {
    swing: () => sfxNoise(0.14, 0.18, 2200),
    hit: () => { sfxNoise(0.1, 0.22, 1400); sfxTone(140, 0.12, "square", 0.18); },
    hurt: () => sfxTone(220, 0.22, "sawtooth", 0.22, 90),
    block: () => sfxTone(500, 0.1, "square", 0.2, 300),
    pickup: () => sfxTone(660, 0.1, "sine", 0.22, 990),
    coin: () => sfxChord([880, 1175], 0.14, "sine", 0.2),
    craft: () => sfxChord([440, 660, 880], 0.16, "triangle", 0.2),
    chop: () => sfxNoise(0.1, 0.22, 900),
    mine: () => sfxNoise(0.09, 0.22, 2600),
    eat: () => sfxNoise(0.12, 0.15, 500),
    drink: () => sfxTone(300, 0.18, "sine", 0.16, 220),
    throwItem: () => sfxTone(260, 0.16, "sine", 0.18, 420),
    bowFire: () => sfxTone(900, 0.08, "triangle", 0.15, 300),
    shoot: () => { sfxTone(1200, 0.07, "square", 0.18, 400); sfxNoise(0.06, 0.1, 4000); },
    fish: () => sfxTone(500, 0.2, "sine", 0.18, 700),
    chest: () => sfxChord([523, 659, 784, 1047], 0.22, "triangle", 0.22),
    doorOpen: () => sfxNoise(0.3, 0.15, 600),
    dayStart: () => sfxChord([392, 523, 659], 0.35, "sine", 0.18),
    nightStart: () => sfxChord([220, 196, 164], 0.5, "sawtooth", 0.15),
    death: () => sfxTone(220, 0.9, "sawtooth", 0.22, 50),
    win: () => sfxChord([523, 659, 784, 1047, 1319], 0.4, "sine", 0.22),
    click: () => sfxTone(700, 0.06, "square", 0.14, 900),
    close: () => sfxTone(420, 0.06, "square", 0.12, 280),
    equip: () => sfxTone(520, 0.08, "triangle", 0.16, 700),
    levelUp: () => sfxChord([523, 659, 784], 0.25, "sine", 0.2),
    fuel: () => sfxNoise(0.18, 0.15, 800),
    cold: () => sfxTone(500, 0.3, "sine", 0.12, 350),
    // v98 新音效
    frost: () => { sfxTone(980, 0.18, "sine", 0.18, 520); sfxNoise(0.1, 0.12, 3600); },
    thunder: () => { sfxNoise(0.24, 0.28, 700); sfxTone(320, 0.22, "sawtooth", 0.22, 70); },
    heal: () => sfxChord([523, 659, 987], 0.22, "sine", 0.16),
    bossSpawn: () => sfxChord([130, 110, 98], 0.55, "sawtooth", 0.24),
  };

  function dispose() {
    pendingTimers.forEach((id) => clearTimeout(id));
    pendingTimers.clear();
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
      masterGain = null;
    }
  }

  return { ensureAudio, setMuted, SFX, dispose };
}
