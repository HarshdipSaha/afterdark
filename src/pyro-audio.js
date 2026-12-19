// Synthesizes crisp realistic concert pyro sounds (mortars, crackle pops, CO2 cryo jets)
// directly through the shared Web Audio context so they respect master mute and spatial pan.
export function createPyroAudio() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;

  function ensureBuffer(audioCtx) {
    if (noiseBuffer && noiseBuffer.sampleRate === audioCtx.sampleRate) return noiseBuffer;
    const len = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffer = buf;
    return buf;
  }

  function connect(audioContext, masterGain) {
    ctx = audioContext;
    master = masterGain;
    ensureBuffer(ctx);
  }

  function playBurst(pan = 0, intensity = 1) {
    if (!ctx || !master || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const buf = ensureBuffer(ctx);

    // 1. Mortar launch thump + sky shell boom
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.38);
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.32 * intensity, now + 0.02);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(oscGain).connect(master);
    osc.start(now);
    osc.stop(now + 0.48);

    // 2. Explosion air-blast noise
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.85);
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.8, Math.min(0.8, pan));
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.26 * intensity, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    src.connect(filter).connect(panner).connect(gain).connect(master);
    src.start(now);
    src.stop(now + 0.92);

    // 3. Secondary sparkling cracker pops
    for (let i = 0; i < 6; i++) {
      const t = now + 0.12 + i * 0.07 + Math.random() * 0.08;
      const pop = ctx.createBufferSource();
      pop.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 1800 + Math.random() * 2400;
      hp.Q.value = 1.6;
      const pPan = ctx.createStereoPanner();
      pPan.pan.value = Math.max(-0.9, Math.min(0.9, pan + (Math.random() - 0.5) * 0.6));
      const pGain = ctx.createGain();
      pGain.gain.setValueAtTime(0.001, t);
      pGain.gain.linearRampToValueAtTime(0.11 * intensity, t + 0.006);
      pGain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      pop.connect(hp).connect(pPan).connect(pGain).connect(master);
      pop.start(t);
      pop.stop(t + 0.11);
    }
  }

  function playCryo() {
    if (!ctx || !master || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const buf = ensureBuffer(ctx);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600, now);
    bp.frequency.exponentialRampToValueAtTime(950, now + 0.75);
    bp.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    src.connect(bp).connect(gain).connect(master);
    src.start(now);
    src.stop(now + 0.88);
  }

  return { connect, playBurst, playCryo };
}
