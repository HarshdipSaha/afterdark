// Arrangement markers for A5ERobJaS_0, fitted to the published set tracklist.
// Tempi are estimates for the live mix. Native media can supply its actual beat onsets.
const sections = [
  [0, 92, 'wave', .43], [230, 126, 'clap', .8], [350, 128, 'bounce', .93],
  [390, 126, 'groove', .84], [535, 127, 'bounce', .89], [665, 128, 'clap', .87],
  [754, 128, 'jump', .97], [1055, 122, 'wave', .76], [1152, 126, 'clap', .87],
  [1249, 124, 'wave', .73], [1312, 126, 'jump', .94], [1365, 128, 'bounce', .88],
  [1375, 124, 'clap', .82], [1407, 128, 'bounce', .86], [1432, 126, 'wave', .72],
  [1473, 128, 'jump', .91], [1680, 128, 'clap', .88], [1770, 127, 'groove', .82],
  [1903, 128, 'jump', .92], [2118, 118, 'wave', .68], [2449, 126, 'clap', .85],
  [2720, 128, 'jump', .97], [3000, 120, 'wave', .75], [3281, 126, 'groove', .87],
  [3506, 126, 'clap', .83], [3889, 130, 'bounce', .94], [3996, 140, 'jump', 1],
  [4043, 132, 'bounce', .91], [4109, 140, 'jump', 1], [4136, 128, 'clap', .87],
  [4243, 103, 'wave', .72],
];
const edcSections = [
  [0, 95, 'wave', .39], [13, 128, 'jump', .89], [481, 128, 'clap', .9],
  [561, 126, 'clap', .84], [570, 128, 'bounce', .9], [882, 122, 'wave', .71],
  [974, 122, 'clap', .82], [1114, 126, 'groove', .78], [1185, 128, 'clap', .9],
  [1600, 128, 'bounce', .94], [1735, 122, 'wave', .8], [1987, 128, 'jump', .96],
  [2124, 124, 'wave', .76], [2479, 130, 'jump', .97], [2569, 120, 'clap', .83],
  [2807, 127, 'bounce', .93], [3042, 124, 'groove', .77], [3123, 132, 'jump', .93],
  [3476, 124, 'wave', .69], [3608, 103, 'wave', .79],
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
  return { beats, phase, move, energy: playing ? energy : .19, cue: playing && cue,
    cueAmount: .94 * Math.max(0, Math.min(1, phrase * 7 + .23, (hold - phrase) * 1.6)),
    jump: playing && cue && move === 'jump' && phrase < .14 };
}

export function createAudioRhythm(analyser, sampleRate) {
  const bins = new Uint8Array(analyser.frequencyBinCount);
  const bassStart = Math.max(1, Math.floor(35 * analyser.fftSize / sampleRate));
  const bassEnd = Math.max(bassStart + 2, Math.ceil(160 * analyser.fftSize / sampleRate));
  const intervals = [];
  let floor = .1;
  let previous = 0;
  let interval = .48;
  let lastBeat = -1;
  let lastSample = -1;
  let beatCount = 0;
  let energy = .28;
  let move = 'clap';
  return (time, playing) => {
    if (time < lastSample -.1 || time - lastSample > 1.5) {
      intervals.length = 0;
      lastBeat = -1;
      beatCount = 0;
      previous = 0;
    }
    if (playing && time - lastSample >= .016) {
      analyser.getByteFrequencyData(bins);
      const bass = bins.subarray(bassStart, bassEnd).reduce((sum, bin) => sum + bin, 0) / ((bassEnd - bassStart) * 255);
      const rise = bass - previous;
      const loud = bass > Math.max(.22, floor * 1.10) && rise > .015;
      const elapsed = time - lastBeat;
      if (loud && elapsed > .26) {
        if (elapsed < 1.3 && lastBeat >= 0) {
          intervals.push(elapsed > interval * 1.6 ? elapsed / 2 : elapsed);
          if (intervals.length > 8) intervals.shift();
          const sorted = intervals.slice().sort((a, b) => a - b);
          interval += (sorted[Math.floor(sorted.length / 2)] - interval) * .36;
        }
        beatCount++;
        if (beatCount % 32 === 0) move = rise > .16 ? 'jump' : beatCount % 64 === 0 ? 'wave' : 'clap';
        lastBeat = time;
      }
      previous = bass;
      floor += (bass - floor) * .035;
      energy += (Math.min(1, bass * 1.13 + .19) - energy) * .18;
      lastSample = time;
    }
    if (lastBeat < 0 || time - lastBeat > 2.8) {
      return { beats: time * 2, phase: (time * 2) % 1, move, energy: playing ? energy : .19, cue: false, cueAmount: 0, jump: false };
    }
    const phase = Math.min(1, Math.max(0, (time - lastBeat) / interval));
    const phrase = beatCount % 32;
    const cue = playing && beatCount >= 32 && phrase < 4;
    return { beats: beatCount + phase, phase, move, energy: playing ? energy : .19, cue,
      cueAmount: Math.min(1, (phrase + phase) * 5 + .35, (4 - phrase - phase) * 1.6),
      jump: cue && move === 'jump' && phrase === 0 && phase < .28 };
  };
}
