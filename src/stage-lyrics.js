import * as THREE from 'three';

// Timed lyrics & cues aligned to Ultra Melbourne 2026 (A5ERobJaS_0) & live show moments.
const TRACKS = [
  { start: 0, end: 188, title: 'INTRO · ULTRA LIVE' },
  { start: 188, end: 270, title: 'HIGH · THE CHAINSMOKERS' },
  { start: 750, end: 880, title: "DON'T LET ME DOWN" },
  { start: 1365, end: 1480, title: 'CLOSER (TEASE)' },
  { start: 2115, end: 2275, title: 'PARIS · THE CHAINSMOKERS' },
  { start: 2995, end: 3270, title: 'CLOSER ♥ GURUGRAM SINGALONG' },
  { start: 4245, end: 4600, title: 'SOMETHING JUST LIKE THIS' },
];

// [startSec, endSec, mainLine, subLine, cue?]
const LYRICS = [
  // Intro (full intro plays from 0:00)
  [5, 16, 'LADIES AND GENTLEMEN…', 'PUT YOUR HANDS TOGETHER', 'hype'],
  [48, 72, 'ULTRA, HOW WE FEELING?', '19 DEC 2026 · GURUGRAM · FRONT ROW FOR TWO', 'hype'],
  [108, 124, 'I NEED EVERYBODY UP RIGHT NOW', 'GURUGRAM · WE ARE LIVE', 'hype'],
  [125, 160, 'THE CHAINSMOKERS LIVE', '19 DEC 2026 · GURUGRAM · FRONT ROW FOR TWO', 'hype'],
  [160, 188, 'MAKE SOME NOISE RIGHT NOW', 'GURUGRAM · WE ARE LIVE', 'hype'],

  // High (3:17 - 4:08)
  [197, 204, "SOMETHING'S TAKING OVER", "I'M FEELING DIFFERENT NOW", ''],
  [204, 213, 'JUST MAKES ME WANT TO GO', "I'LL TAKE YOU DEEPER WHEN I'M WITH YOU AGAIN", ''],
  [213, 227, 'TAKE ME TO A PLACE', 'WE JUST NEED TO ESCAPE FROM UNDERNEATH', ''],
  [230, 248, 'TONIGHT WE ARE LIVE', 'GURUGRAM · FRONT ROW', 'drop'],

  // Don't Let Me Down (12:34 - 14:22)
  [754, 766, 'CRASHING, HIT A WALL', 'RIGHT NOW I NEED A MIRACLE — HURRY UP NOW', ''],
  [766, 777, 'STRANDED, REACHING OUT', "I CALL YOUR NAME BUT YOU'RE NOT AROUND", ''],
  [777, 791, 'I NEED YOU, I NEED YOU RIGHT NOW', 'YEAH, I NEED YOU RIGHT NOW', 'drop'],
  [791, 800, "DON'T LET ME DOWN", "THINK I'M LOSING MY MIND NOW — I'M HERE", 'drop'],
  [800, 821, "DON'T LET ME DOWN, DOWN, DOWN", 'HANDS UP IN THE AIR', 'drop'],
  [821, 834, "DON'T LET ME DOWN, DON'T LET ME DOWN", 'DOWN, DOWN, DOWN', 'pyro'],
  [834, 845, 'RUNNING OUT OF TIME', 'I REALLY THOUGHT YOU WERE ON MY SIDE', ''],
  [845, 862, "DON'T LET ME DOWN", 'I NEED YOU RIGHT NOW', 'drop'],

  // Closer tease (22:55 - 23:03)
  [1375, 1383, 'SO BABY, PULL ME CLOSER', 'IN THE BACKSEAT OF YOUR ROVER', 'drop'],

  // Paris (35:36 - 37:45)
  [2136, 2148, 'WE WERE STAYING IN PARIS', 'TO GET AWAY FROM YOUR PARENTS', ''],
  [2148, 2155, 'HOW COULD I LET YOU FALL BY YOURSELF', "WHILE I'M WASTING WITH SOMEONE ELSE", ''],
  [2155, 2166, 'IF WE GO DOWN THEN WE GO DOWN TOGETHER', "THEY'LL SAY YOU COULD DO ANYTHING, THEY'LL SAY I WAS CLEVER", ''],
  [2166, 2183, "WE'LL GET AWAY WITH EVERYTHING", "LET'S SHOW THEM WE ARE BETTER", 'pyro'],
  [2184, 2196, 'WE WERE STAYING IN PARIS', 'POSTING PICTURES OF YOURSELF ON THE INTERNET', ''],
  [2204, 2224, 'IF WE GO DOWN THEN WE GO DOWN TOGETHER', "LET'S SHOW THEM WE ARE BETTER", ''],
  [2243, 2263, 'IF WE GO DOWN THEN WE GO DOWN TOGETHER', "LET'S SHOW THEM WE ARE BETTER", 'pyro'],

  // Closer full singalong (50:00 - 54:25)
  [2997, 3015, 'CLOSER · FOR YOU TONIGHT ♥', "NO TICKETS NEEDED — WE'RE RIGHT HERE", ''],
  [3015, 3032, 'CLOSER · FRONT ROW FOR TWO', 'STAY CLOSE TONIGHT ♥', ''],
  [3032, 3042, 'HEY, I WAS DOING JUST FINE BEFORE I MET YOU', "I DRANK TOO MUCH AND THAT'S AN ISSUE BUT I'M OKAY", ''],
  [3042, 3053, 'HEY, YOU TELL YOUR FRIENDS IT WAS NICE TO MEET THEM', 'BUT I HOPE I NEVER SEE THEM AGAIN', ''],
  [3053, 3058, 'I KNOW IT BREAKS YOUR HEART', 'MOVED TO THE CITY IN A BROKE-DOWN CAR', ''],
  [3058, 3064, 'FOUR YEARS, NO CALLS', 'NOW YOU’RE LOOKING PRETTY IN A HOTEL BAR', ''],
  [3064, 3072, 'AND I CAN’T STOP', 'NO, I CAN’T STOP', ''],
  [3072, 3078, 'SO BABY, PULL ME CLOSER', 'IN THE BACKSEAT OF YOUR ROVER THAT I KNOW YOU CAN’T AFFORD', 'drop'],
  [3078, 3083, 'BITE THAT TATTOO ON YOUR SHOULDER', 'PULL THE SHEETS RIGHT OFF THE CORNER', 'drop'],
  [3083, 3090, 'OF THE MATTRESS THAT YOU STOLE', 'FROM YOUR ROOMMATE BACK IN BOULDER', 'drop'],
  [3090, 3115, 'WE AIN’T EVER GETTING OLDER ♥', 'NO, WE AIN’T EVER GETTING OLDER', 'pyro'],
  [3115, 3124, 'LOOK AS GOOD AS THE DAY I MET YOU', 'I FORGET JUST WHY I LEFT YOU, I WAS INSANE', ''],
  [3124, 3136, 'STAY AND PLAY THAT BLINK-182 SONG', 'THAT WE BEAT TO DEATH IN TUCSON, OKAY', ''],
  [3136, 3154, 'NOW YOU’RE LOOKING PRETTY IN A HOTEL BAR', 'AND I CAN’T STOP — NO, I CAN’T STOP', ''],
  [3196, 3202, 'SO BABY, PULL ME CLOSER', 'IN THE BACKSEAT OF YOUR ROVER THAT I KNOW YOU CAN’T AFFORD', 'drop'],
  [3202, 3207, 'BITE THAT TATTOO ON YOUR SHOULDER', 'PULL THE SHEETS RIGHT OFF THE CORNER', 'drop'],
  [3207, 3213, 'OF THE MATTRESS THAT YOU STOLE', 'FROM YOUR ROOMMATE BACK IN BOULDER', 'drop'],
  [3213, 3234, 'WE AIN’T EVER GETTING OLDER ♥', 'TONIGHT WE’RE STILL IN THE FRONT ROW', 'pyro'],

  // Finale: Something Just Like This (1:10:57 - 1:16:22)
  [4257, 4268, 'THERE IS ONE SPECIAL SONG LEFT ♥', 'SOMETHING JUST LIKE THIS', ''],
  [4268, 4275, "I'VE BEEN READING BOOKS OF OLD", 'THE LEGENDS AND THE MYTHS', ''],
  [4275, 4279, 'ACHILLES AND HIS GOLD', 'HERCULES AND HIS GIFTS', ''],
  [4279, 4287, "SPIDER-MAN'S CONTROL", 'AND BATMAN WITH HIS FISTS', ''],
  [4287, 4291, 'SHE SAID, WHERE’D YOU WANNA GO?', 'HOW MUCH YOU WANNA RISK?', ''],
  [4291, 4296, "I'M NOT LOOKING FOR SOMEBODY", 'WITH SOME SUPERHUMAN GIFTS', ''],
  [4296, 4301, 'SOME SUPERHERO', 'SOME FAIRYTALE BLISS', ''],
  [4301, 4304, 'JUST SOMETHING I CAN TURN TO', 'SOMEBODY I CAN KISS', ''],
  [4304, 4344, 'I WANT SOMETHING JUST LIKE THIS ♥', 'DOO-DOO-DOO · DOO-DOO-DOO', 'pyro'],
  [4344, 4360, 'THE LEGENDS AND THE MYTHS', "I'M NOT THE KIND OF PERSON THAT IT FITS", ''],
  [4360, 4365, 'SHE SAID, WHERE’D YOU WANNA GO?', 'HOW MUCH YOU WANNA RISK?', ''],
  [4365, 4377, 'SOME SUPERHERO, SOME FAIRYTALE BLISS', 'JUST SOMETHING I CAN TURN TO, SOMEBODY I CAN KISS', ''],
  [4377, 4435, 'I WANT SOMETHING JUST LIKE THIS ♥', 'DOO-DOO-DOO · HANDS UP', 'pyro'],
  [4435, 4458, 'IF YOU GOT A GIRL NEXT TO YOU ♥', 'PUT HER UP ON YOUR SHOULDERS RIGHT NOW', 'pyro'],
  [4478, 4525, 'I WANT SOMETHING JUST LIKE THIS ♥', 'THE CHAINSMOKERS · 19 DEC 2026 · GURUGRAM', 'pyro'],
  [4525, 4583, 'I WANT SOMETHING JUST LIKE THIS ♥', 'THANK YOU FOR TONIGHT · FRONT ROW FOR TWO', 'pyro'],
];

export const SHOW_MOMENTS = [
  { id: 'intro', label: 'Intro', time: 0 },
  { id: 'dlmd', label: "Don't Let Me Down", time: 754 },
  { id: 'paris', label: 'Paris', time: 2135 },
  { id: 'closer', label: 'Closer ♥', time: 3030 },
  { id: 'sjlt', label: 'Finale ♥', time: 4258 },
];

export function getStageCue(time, playing) {
  if (!playing) {
    return {
      title: 'AFTERDARK · 19 DEC 2026 · GURUGRAM',
      main: 'THE CHAINSMOKERS',
      sub: 'FRONT ROW FOR TWO · READY WHEN YOU ARE',
      cue: '',
    };
  }
  const track = TRACKS.find((t) => time >= t.start && time <= t.end);
  const line = LYRICS.find(([a, b]) => time >= a && time < b);
  if (line) {
    return {
      title: track?.title || 'THE CHAINSMOKERS · LIVE',
      main: line[2],
      sub: line[3],
      cue: line[4],
    };
  }
  return {
    title: track?.title || 'THE CHAINSMOKERS · GURUGRAM',
    main: track ? track.title.split(' · ')[0] : 'THE CHAINSMOKERS LIVE',
    sub: '19 DEC 2026 · FRONT ROW',
    cue: '',
  };
}

export function createLyricBoards(stage) {
  // Exact 15:1 canvas-to-plane aspect ratio (1920x128 -> 27.0 x 1.80) so text is razor-sharp & zero-stretch
  const topCanvas = document.createElement('canvas');
  topCanvas.width = 1920;
  topCanvas.height = 128;
  const topCtx = topCanvas.getContext('2d');
  const topTex = new THREE.CanvasTexture(topCanvas);
  topTex.colorSpace = THREE.SRGBColorSpace;
  topTex.anisotropy = 4;

  // Exact 9.14:1 canvas-to-plane aspect ratio (1024x112 -> 8.65 x 0.946)
  const boothCanvas = document.createElement('canvas');
  boothCanvas.width = 1024;
  boothCanvas.height = 112;
  const boothCtx = boothCanvas.getContext('2d');
  const boothTex = new THREE.CanvasTexture(boothCanvas);
  boothTex.colorSpace = THREE.SRGBColorSpace;
  boothTex.anisotropy = 4;

  // Giant lyric marquee cleanly tucked below upper truss beam
  const topBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(27.0, 1.80),
    new THREE.MeshBasicMaterial({ map: topTex, transparent: true, depthWrite: false })
  );
  topBoard.position.set(0, 19.72, -20.36);
  topBoard.renderOrder = 14;
  stage.add(topBoard);

  // Crisp LED board on the front of the DJ booth (unobstructed!)
  const boothBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(8.65, 0.946),
    new THREE.MeshBasicMaterial({ map: boothTex, transparent: true, depthWrite: false })
  );
  boothBoard.position.set(0, 2.38, -13.15);
  boothBoard.renderOrder = 14;
  stage.add(boothBoard);

  let lastKey = '';

  function drawMarquee(cue, accentHex) {
    const { title, main, sub } = cue;
    const key = `${title}|${main}|${sub}`;
    if (key === lastKey) return;
    lastKey = key;

    // Top marquee canvas
    topCtx.clearRect(0, 0, topCanvas.width, topCanvas.height);
    const bg = topCtx.createLinearGradient(0, 0, topCanvas.width, 0);
    bg.addColorStop(0, 'rgba(9, 14, 28, 0.84)');
    bg.addColorStop(0.5, 'rgba(14, 20, 40, 0.96)');
    bg.addColorStop(1, 'rgba(9, 14, 28, 0.84)');
    topCtx.fillStyle = bg;
    topCtx.fillRect(0, 0, topCanvas.width, topCanvas.height);

    topCtx.fillStyle = accentHex;
    topCtx.fillRect(0, 0, topCanvas.width, 3);
    topCtx.fillRect(0, topCanvas.height - 3, topCanvas.width, 3);

    topCtx.textAlign = 'center';
    topCtx.textBaseline = 'middle';

    topCtx.font = '700 18px "DM Sans", sans-serif';
    topCtx.fillStyle = '#ffcf96';
    topCtx.fillText(title, topCanvas.width * 0.5, 24);

    topCtx.save();
    topCtx.font = '800 50px "Barlow Condensed", Impact, sans-serif';
    topCtx.shadowColor = accentHex;
    topCtx.shadowBlur = 14;
    topCtx.fillStyle = '#ffffff';
    topCtx.fillText(main, topCanvas.width * 0.5, 66, 1780);
    topCtx.restore();

    if (sub) {
      topCtx.font = '700 20px "DM Sans", sans-serif';
      topCtx.fillStyle = '#dce5ff';
      topCtx.fillText(sub, topCanvas.width * 0.5, 105, 1780);
    }
    topTex.needsUpdate = true;

    // DJ Booth front LED canvas
    boothCtx.clearRect(0, 0, boothCanvas.width, boothCanvas.height);
    boothCtx.fillStyle = 'rgba(7, 11, 24, 0.96)';
    boothCtx.fillRect(0, 0, boothCanvas.width, boothCanvas.height);
    boothCtx.fillStyle = accentHex;
    boothCtx.fillRect(0, 0, boothCanvas.width, 4);
    boothCtx.fillRect(0, boothCanvas.height - 4, boothCanvas.width, 4);

    boothCtx.textAlign = 'center';
    boothCtx.textBaseline = 'middle';
    boothCtx.font = '800 44px "Barlow Condensed", Impact, sans-serif';
    boothCtx.fillStyle = '#ffffff';
    boothCtx.fillText(main, boothCanvas.width * 0.5, 42, 950);

    boothCtx.font = '700 19px "DM Sans", sans-serif';
    boothCtx.fillStyle = '#ffcf96';
    boothCtx.fillText(sub || title, boothCanvas.width * 0.5, 84, 950);
    boothTex.needsUpdate = true;
  }

  return {
    update(time, playing, accentColor) {
      const cue = getStageCue(time, playing);
      drawMarquee(cue, `#${accentColor.getHexString()}`);
      return cue;
    },
  };
}
