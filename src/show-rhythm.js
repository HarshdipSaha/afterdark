// Arrangement markers for A5ERobJaS_0 fitted to actual song tempos.
// Slower songs (Closer 95 BPM, Paris 100 BPM, SJLT 103 BPM, DLMD 80 half-time) sway naturally.
const sections = [
  [0, 92, 'wave', .38], [128, 98, 'groove', .62], [197, 116, 'groove', .72],
  [230, 124, 'clap', .76], [350, 126, 'bounce', .88], [390, 124, 'groove', .80],
  [535, 126, 'bounce', .85], [665, 126, 'clap', .84],
  // Don't Let Me Down (half-time 80 verse -> ~96 chorus bounce)
  [754, 80, 'wave', .66], [791, 96, 'bounce', .88], [821, 96, 'jump', .92],
  [834, 80, 'wave', .64], [845, 96, 'bounce', .86], [880, 116, 'groove', .78],
  [1055, 110, 'wave', .66], [1152, 120, 'clap', .80], [1249, 108, 'wave', .66],
  [1312, 122, 'bounce', .88], [1365, 95, 'wave', .70], [1375, 95, 'clap', .78],
  [1407, 122, 'bounce', .82], [1432, 114, 'wave', .66], [1473, 124, 'bounce', .85],
  [1680, 124, 'clap', .82], [1770, 122, 'groove', .78], [1903, 124, 'bounce', .86],
  // Paris (~100 BPM)
  [2118, 100, 'wave', .58], [2155, 100, 'groove', .76], [2184, 100, 'wave', .60],
  [2243, 100, 'groove', .80], [2280, 120, 'groove', .76],
  [2449, 122, 'clap', .80], [2720, 124, 'bounce', .90],
  // Closer (~95 BPM)
  [3000, 95, 'wave', .60], [3072, 95, 'groove', .82], [3115, 95, 'wave', .64],
  [3196, 95, 'bounce', .86], [3234, 95, 'wave', .60], [3281, 122, 'groove', .82],
  [3506, 122, 'clap', .78], [3889, 126, 'bounce', .88], [3996, 130, 'jump', .92],
  [4043, 126, 'bounce', .86], [4109, 130, 'jump', .92], [4136, 122, 'clap', .82],
  // Something Just Like This (103 BPM)
  [4243, 103, 'wave', .62], [4304, 103, 'groove', .82], [4344, 103, 'wave', .64],
  [4377, 103, 'bounce', .86], [4435, 103, 'wave', .76], [4478, 103, 'groove', .80],
];

const edcSections = [
  [0, 92, 'wave', .38], [13, 124, 'bounce', .85], [481, 124, 'clap', .84],
  [561, 122, 'clap', .80], [570, 124, 'bounce', .85], [882, 102, 'wave', .64],
  [974, 118, 'clap', .78], [1114, 122, 'groove', .74], [1185, 124, 'clap', .84],
  [1600, 124, 'bounce', .88], [1735, 100, 'wave', .72], [1987, 124, 'bounce', .88],
  [2124, 100, 'wave', .68], [2479, 126, 'bounce', .90], [2569, 116, 'clap', .78],
  [2807, 124, 'bounce', .86], [3042, 100, 'groove', .72], [3123, 126, 'bounce', .86],
  [3476, 100, 'wave', .64], [3608, 103, 'wave', .72],
];

export function timedRhythm(time, playing, alternateSet = false) {
  const markers = alternateSet ? edcSections : sections;
  let index = markers.length - 1;
  while (index > 0 && markers[index][0] > time) index--;
  const [start, bpm, move, energy] = markers[index];
  const beats = (time - start) * bpm / 60;
  const phase = beats - Math.floor(beats);
  const phrase = beats % 32;
  const hold = move === 'wave' ? 8 : 4;
  const cue = (index > 0 || beats > 32) && phrase < hold;
  return {
    beats,
    phase,
    move,
    energy: playing ? energy : .18,
    cue: playing && cue,
    cueAmount: .76 * Math.max(0, Math.min(1, phrase * 5 + .2, (hold - phrase) * 1.4)),
    jump: playing && cue && move === 'jump' && phrase < .14,
  };
}

export function createAudioRhythm(analyser, sampleRate) {
  const bins = new Uint8Array(analyser.frequencyBinCount);
  const bassStart = Math.max(1, Math.floor(40 * analyser.fftSize / sampleRate));
  const bassEnd = Math.max(bassStart + 2, Math.ceil(140 * analyser.fftSize / sampleRate));
  const intervals = [];
  let floor = .12;
  let previous = 0;
  let interval = .58; // relaxed default ~103 BPM
  let lastBeat = -1;
  let lastSample = -1;
  let beatCount = 0;
  let energy = .28;
  return (time, playing, alternateSet = false) => {
    const song = timedRhythm(time, playing, alternateSet);
    if (time < lastSample - .1 || time - lastSample > 1.5) {
      intervals.length = 0;
      lastBeat = -1;
      beatCount = 0;
      previous = 0;
      energy = song.energy;
    }
    if (playing && time - lastSample >= .024) {
      analyser.getByteFrequencyData(bins);
      let sum = 0;
      for (let i = bassStart; i < bassEnd; i++) sum += bins[i];
      const bass = sum / ((bassEnd - bassStart) * 255);
      const rise = bass - previous;
      const loud = bass > Math.max(.26, floor * 1.18) && rise > .032;
      const elapsed = time - lastBeat;
      // Enforce >= 0.42s spacing (~142 BPM ceiling) to ignore hi-hats & vocal transients
      if (loud && elapsed > .42) {
        if (elapsed < 1.35 && lastBeat >= 0) {
          const norm = elapsed > interval * 1.65 ? elapsed / 2 : elapsed;
          intervals.push(Math.max(.45, Math.min(.74, norm)));
          if (intervals.length > 8) intervals.shift();
          const sorted = intervals.slice().sort((a, b) => a - b);
          interval += (sorted[Math.floor(sorted.length / 2)] - interval) * .28;
        }
        beatCount++;
        lastBeat = time;
      }
      previous = bass;
      floor += (bass - floor) * .03;
      // Smoothly blend real audio energy with song arrangement energy so crowd stays graceful
      const targetEnergy = song.energy * 0.65 + Math.min(.92, bass * .85 + .18) * 0.35;
      energy += (targetEnergy - energy) * .10;
      lastSample = time;
    }
    if (lastBeat < 0 || time - lastBeat > 2.8) {
      return {
        beats: song.beats,
        phase: song.phase,
        move: song.move,
        energy: playing ? energy : .18,
        cue: song.cue,
        cueAmount: song.cueAmount,
        jump: song.jump,
      };
    }
    const phase = Math.min(1, Math.max(0, (time - lastBeat) / interval));
    const phrase = beatCount % 32;
    const hold = song.move === 'wave' ? 6 : 4;
    const cue = playing && beatCount >= 16 && phrase < hold;
    return {
      beats: beatCount + phase,
      phase,
      move: song.move,
      energy: playing ? energy : .18,
      cue,
      cueAmount: .76 * Math.min(1, (phrase + phase) * 4 + .28, (hold - phrase - phase) * 1.4),
      jump: cue && song.move === 'jump' && phrase === 0 && phase < .24,
    };
  };
}
