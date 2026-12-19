import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-700.css';
import {
  createIcons, ArrowLeft, ArrowUpRight, Maximize, Volume2, VolumeX, Mouse, Hand,
  ChevronUp, ChevronLeft, ChevronDown, ChevronRight,
} from 'lucide';
import './style.css';
import { createAudioRhythm, timedRhythm } from './show-rhythm.js';

createIcons({ icons: { ArrowLeft, ArrowUpRight, Maximize, Volume2, VolumeX, Mouse, Hand,
  ChevronUp, ChevronLeft, ChevronDown, ChevronRight }, attrs: { 'aria-hidden': 'true' } });

const recordings = [
  { id: 'A5ERobJaS_0', title: 'The Chainsmokers live at Ultra Melbourne 2026' },
  { id: '3AQ_Srbe1lQ', title: 'The Chainsmokers live at EDC Las Vegas 2026' },
];
const asset = name => new URL(`${import.meta.env.BASE_URL}${name}`, document.baseURI);
const configuredVideo = import.meta.env.VITE_PERFORMANCE_URL;
const localUrl = configuredVideo ? new URL(configuredVideo, document.baseURI) : asset('performance.mp4');
const $ = selector => document.querySelector(selector);
const lobby = $('.lobby');
const venue = $('.venue');
const world = $('.world');
const screenFrame = $('.screen-frame');
const screen = $('.screen-video');
const status = $('.show-status');
const resume = $('.resume');
const external = $('.external');
const enter = $('.enter');
const moveButtons = [...document.querySelectorAll('[data-move]')];
const fullscreenButtons = [...document.querySelectorAll('.fullscreen')];
const crowdBed = new Audio(asset('crowd.mp3'));
const crowdCheer = new Audio(asset('cheering.mp3'));
crowdBed.loop = true;
crowdBed.preload = crowdCheer.preload = 'auto';

let arena;
let arenaTask;
let active = false;
let muted = false;
let playing = false;
let nativeVideo;
let iframe;
let player;
let recording = 0;
let recordingStarted = false;
let apiTask;
let playerReady = false;
let delayedStatus;
let crowdMix;
let cheerMix;
let audioContext;
let showAudio;
let lastCheer = 0;
let openingCheer = false;
let atRail = false;
let showTime = 0;
let lastSample = 0;
let run = 0;

const venueSource = configuredVideo ? Promise.resolve(true) : fetch(localUrl, { method: 'HEAD' })
  .then(response => response.ok && response.headers.get('content-type')?.startsWith('video/mp4'))
  .catch(() => false);

function note(message = '', action = '') {
  $('.status-message').textContent = message;
  status.hidden = !message;
  resume.hidden = action !== 'resume';
  external.hidden = action !== 'external';
}

function musicClock(timestamp) {
  if (nativeVideo || timestamp - lastSample > .24) {
    showTime = nativeVideo?.currentTime ?? (playerReady ? player.getCurrentTime() : 0) ?? 0;
    lastSample = timestamp;
  }
  const time = showTime + (playing && !nativeVideo ? Math.min(.25, timestamp - lastSample) : 0);
  const rhythm = showAudio?.rhythm(time, playing) ?? timedRhythm(time, playing, recording === 1);
  return { time, playing, rhythm };
}

function buildCrowdMix() {
  if (audioContext || !window.AudioContext) return;
  audioContext = new AudioContext();
  const master = audioContext.createGain();
  master.connect(audioContext.destination);
  function attach(audio, level) {
    const gain = audioContext.createGain();
    const pan = audioContext.createStereoPanner();
    gain.gain.value = level;
    audioContext.createMediaElementSource(audio).connect(pan).connect(gain).connect(master);
    return { gain, pan, master };
  }
  crowdMix = attach(crowdBed, .19);
  cheerMix = attach(crowdCheer, .34);
}

function setCrowdPosition(x, z, yaw) {
  if (playing && z < -.9 && !atRail) {
    atRail = true;
    cheer();
  }
  if (!crowdMix) return;
  const t = audioContext.currentTime;
  const pan = Math.max(-.65, Math.min(.65, -x / 27 - Math.sin(yaw) * .28));
  crowdMix.pan.pan.setTargetAtTime(pan, t, .25);
  crowdMix.gain.gain.setTargetAtTime(.16 + (z > 6 && z < 24 ? .09 : 0), t, .3);
}

function playCrowd() {
  try {
    buildCrowdMix();
    audioContext?.resume().catch(() => {});
    crowdBed.play().catch(() => {});
  } catch {
    crowdBed.play().catch(() => {});
  }
}

function cheer() {
  if (!active || Date.now() - lastCheer < 3000) return;
  lastCheer = Date.now();
  if (cheerMix) cheerMix.pan.pan.value = (Math.random() - .5) * .85;
  crowdCheer.currentTime = 0;
  crowdCheer.play().catch(() => {});
  arena?.react();
}

function applyMute() {
  $('.sound-on').hidden = muted;
  $('.sound-off').hidden = !muted;
  $('.mute').setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
  $('.mute').title = muted ? 'Unmute' : 'Mute';
  if (crowdMix) crowdMix.master.gain.setTargetAtTime(muted ? 0 : 1, audioContext.currentTime, .05);
  crowdBed.muted = crowdCheer.muted = muted;
  if (showAudio) showAudio.gain.gain.setTargetAtTime(muted ? 0 : 1, audioContext.currentTime, .07);
  else if (nativeVideo) nativeVideo.muted = muted;
  if (playerReady) {
    if (muted) player.mute();
    else player.unMute();
  }
}

function loadApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!apiTask) apiTask = new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => { script.remove(); apiTask = null; reject(); };
    document.head.append(script);
  });
  return apiTask;
}

function showPlaying() {
  playing = true;
  clearTimeout(delayedStatus);
  note();
  if (!openingCheer) {
    openingCheer = true;
    cheer();
  }
}

function showEnded() {
  playing = false;
  playerReady = false;
  player?.destroy();
  player = null;
  iframe = null;
  releaseNativeVideo();
  screen.replaceChildren();
  arena?.showStageLights();
  note('End of the set');
  cheer();
}

function disconnectShowAudio() {
  if (!showAudio) return;
  showAudio.source.disconnect();
  showAudio.analyser.disconnect();
  showAudio.gain.disconnect();
  showAudio = null;
}

function releaseNativeVideo() {
  const video = nativeVideo;
  nativeVideo = null;
  disconnectShowAudio();
  if (video) {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
}

function attachLocal(session) {
  const video = document.createElement('video');
  nativeVideo = video;
  const isCurrent = () => active && run === session && video === nativeVideo;
  video.className = 'local-performance';
  video.playsInline = true;
  video.crossOrigin = 'anonymous';
  video.src = localUrl;
  video.autoplay = true;
  video.muted = muted;
  video.controls = false;
  video.tabIndex = -1;
  video.disablePictureInPicture = true;
  if (audioContext) {
    const source = audioContext.createMediaElementSource(video);
    const analyser = audioContext.createAnalyser();
    const gain = audioContext.createGain();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = .24;
    gain.gain.value = muted ? 0 : 1;
    video.muted = false;
    source.connect(analyser).connect(gain).connect(audioContext.destination);
    showAudio = { source, analyser, gain, rhythm: createAudioRhythm(analyser, audioContext.sampleRate) };
  }
  video.addEventListener('playing', () => { if (isCurrent()) showPlaying(); });
  video.addEventListener('ended', () => { if (isCurrent()) showEnded(); });
  video.addEventListener('error', () => { if (isCurrent()) startYouTube(session); });
  video.addEventListener('pause', () => { if (isCurrent()) playing = false; });
  screen.replaceChildren(video);
  arena?.setVideo(video);
  video.play().catch(() => {
    if (isCurrent()) note('Ready when you are.', 'resume');
  });
}

function startYouTube(session, index = 0) {
  const source = recordings[index];
  recording = index;
  recordingStarted = false;
  showTime = lastSample = 0;
  arena?.setVideo(null);
  releaseNativeVideo();
  iframe = document.createElement('iframe');
  iframe.title = source.title;
  const params = new URLSearchParams({ autoplay: '1', playsinline: '1', controls: '0', disablekb: '1', enablejsapi: '1', origin: location.origin, rel: '0', fs: '0' });
  iframe.src = `https://www.youtube.com/embed/${source.id}?${params}`;
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  external.href = `https://www.youtube.com/watch?v=${source.id}`;
  screen.replaceChildren(iframe);
  delayedStatus = setTimeout(() => {
    if (active && session === run && !playing) note('The recording is taking longer to load.', playerReady ? 'resume' : 'external');
  }, 12500);
  loadApi().then(YT => {
    if (!active || session !== run) return;
    player = new YT.Player(iframe, { events: {
      onReady(event) {
        if (run !== session || !active || index !== recording) return;
        playerReady = true;
        event.target.setVolume(85);
        applyMute();
        event.target.playVideo();
      },
      onStateChange({ data }) {
        if (run !== session || !active || index !== recording) return;
        if (data === 1) { recordingStarted = true; showPlaying(); }
        else if (data === 2) { playing = false; note('Show paused', 'resume'); }
        else if (data === 0) showEnded();
      },
      onAutoplayBlocked() {
        if (run === session && index === recording && active && !playing) note('Ready when you are.', 'resume');
      },
      onError() {
        if (run !== session || !active || index !== recording) return;
        clearTimeout(delayedStatus);
        playerReady = playing = false;
        player?.destroy();
        player = null;
        iframe?.remove();
        iframe = null;
        if (!recordingStarted && recordings[index + 1]) {
          note('Loading the EDC set…');
          startYouTube(session, index + 1);
        } else {
          arena?.showStageLights();
          note('The stage recording couldn’t load.', 'external');
        }
      },
    } });
  }).catch(() => {
    if (run === session && active && !playing) note('Play on the stage screen, or open the recording.', 'external');
  });
}

function loadArena() {
  arenaTask ??= import('./arena.js').then(async ({ mountArena }) => {
    arena = await mountArena(world, screenFrame, musicClock, setCrowdPosition);
    venue.classList.remove('venue-fallback');
    world.classList.add('is-ready');
    if (nativeVideo) arena.setVideo(nativeVideo);
    return arena;
  }).catch(error => { arenaTask = null; throw error; });
  return arenaTask;
}

async function enterShow() {
  if (active) return;
  const session = ++run;
  recording = 0;
  openingCheer = atRail = false;
  lastCheer = 0;
  venue.hidden = false;
  lobby.hidden = true;
  active = true;
  world.focus({ preventScroll: true });
  playCrowd();
  note('Opening the stage…');
  const ready = loadArena().catch(error => {
    console.warn('3D venue unavailable.', error);
    venue.classList.add('venue-fallback');
  });
  const [instance, hasLocalVideo] = await Promise.all([ready, venueSource]);
  if (!active || session !== run) return;
  instance?.setActive(true);
  if (hasLocalVideo) attachLocal(session);
  else startYouTube(session);
}

function leaveShow() {
  run++;
  active = playing = playerReady = false;
  clearTimeout(delayedStatus);
  arena?.setActive(false);
  arena?.setVideo(null);
  player?.destroy();
  player = null;
  releaseNativeVideo();
  iframe?.remove();
  iframe = null;
  screen.replaceChildren();
  crowdBed.pause();
  crowdCheer.pause();
  for (const button of moveButtons) button.classList.remove('is-held');
  showTime = lastSample = 0;
  venue.hidden = true;
  lobby.hidden = false;
  enter.focus();
}

function preloadArena() {
  import('./arena.js').then(({ prepareCrowdModels }) => prepareCrowdModels()).catch(() => {});
}
enter.addEventListener('pointerenter', preloadArena, { once: true });
enter.addEventListener('focus', preloadArena, { once: true });
enter.addEventListener('click', enterShow);
$('.leave').addEventListener('click', leaveShow);
$('.cheer').addEventListener('click', () => { cheer(); world.focus({ preventScroll: true }); });
$('.mute').addEventListener('click', () => { muted = !muted; applyMute(); });
resume.addEventListener('click', () => {
  playCrowd();
  if (nativeVideo) nativeVideo.play().catch(() => {});
  else if (playerReady) player.playVideo();
  else { note('Play on the stage screen, or open the recording.', 'external'); }
  world.focus({ preventScroll: true });
});
window.addEventListener('keydown', event => {
  if (!active || !venue.contains(document.activeElement)) return;
  if (event.code === 'Space' && !event.repeat && document.activeElement === world) {
    event.preventDefault();
    cheer();
  } else if (event.key === 'Escape' && !document.fullscreenElement) {
    leaveShow();
  }
});

for (const button of moveButtons) {
  button.addEventListener('pointerdown', event => {
    button.setPointerCapture(event.pointerId);
    button.classList.add('is-held');
    arena?.setKey(button.dataset.move, true);
  });
  const release = () => {
    button.classList.remove('is-held');
    arena?.setKey(button.dataset.move, false);
  };
  button.addEventListener('lostpointercapture', release);
}
for (const button of fullscreenButtons) {
  if (!document.fullscreenEnabled) button.hidden = true;
  button.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {}
  });
}
document.addEventListener('fullscreenchange', () => {
  const label = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
  for (const button of fullscreenButtons) {
    button.title = label;
    button.setAttribute('aria-label', label);
  }
});
