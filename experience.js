'use strict';

const tracks = [
  { id: 'h2MmEWV7fxw', side: 'Side A', title: 'Hold Me Tight', artist: 'Skyline', audio: null },
  { id: '4DN9QlooLRE', side: 'Side B', title: 'Love Is', artist: 'The Ridleys', audio: null },
];
const stage = document.querySelector('#stage');
const scenes = [...stage.querySelectorAll('[data-scene]')];
const steps = [...document.querySelectorAll('.progress li')];
const site = document.querySelector('.site');
const envelope = document.querySelector('#open-letter');
const dock = document.querySelector('#soundtrack');
const openPlayer = document.querySelector('#open-player');
const record = document.querySelector('#record');
const playerStatus = document.querySelector('#player-status');
const musicStatus = document.querySelector('#music-status');
const playButtons = [...document.querySelectorAll('[data-play]')];
const showReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const stars = document.createDocumentFragment();

for (let index = 0; index < 105; index += 1) {
  const star = document.createElement('span');
  star.style.cssText = `--x:${Math.random() * 100}%;--y:${Math.random() * 100}%;--size:${Math.random() * 1.85 + .7}px;--opacity:${Math.random() * .59 + .14}`;
  stars.append(star);
}
document.querySelector('.sky').append(stars);

let sceneIndex = 0;
let activeTrack = 0;
let loadedTrack = null;
let requestedPlay = false;
let playing = false;
let waiting = false;
let error = '';
let envelopeTimer;

function showScene(next) {
  if (sceneIndex === next) return;
  scenes[sceneIndex].hidden = true;
  steps[sceneIndex].removeAttribute('aria-current');
  sceneIndex = next;
  scenes[next].hidden = false;
  steps[next].setAttribute('aria-current', 'step');
  document.querySelector('#chapter-number').textContent = `0${next + 1}`;
  scenes[next].querySelector('h1, h2').focus({ preventScroll: true });
  stage.scrollTop = 0;
  window.scrollTo(0, 0);
}

function showDock(visible) {
  dock.hidden = !visible;
  site.classList.toggle('has-player', visible);
  openPlayer.setAttribute('aria-expanded', String(visible));
}

function renderPlayer() {
  const track = tracks[activeTrack];
  const artist = document.createElement('span');
  artist.textContent = `— ${track.artist}`;
  document.querySelector('#track-label').textContent = track.side;
  document.querySelector('#track-name').replaceChildren(`${track.title} `, artist);
  document.querySelector('#track-link').href = `https://music.youtube.com/watch?v=${track.id}`;
  const label = requestedPlay || playing ? 'Pause' : 'Play';
  playButtons.forEach(button => {
    button.textContent = label;
    button.setAttribute('aria-label', `${label} ${track.title}`);
  });
  record.classList.toggle('is-playing', loadedTrack === 1 && playing);
  const message = error || (waiting ? 'Loading audio…' : '');
  if (playerStatus.textContent !== message) playerStatus.textContent = message;
  if (musicStatus.textContent !== message) musicStatus.textContent = message;
}

const audio = new Audio();
audio.preload = 'none';
let playbackAttempt = 0;

async function requestPlayback() {
  showDock(true);
  const track = tracks[activeTrack];
  if (!track.audio) {
    error = 'Background audio isn’t available for this track. Open it in YouTube Music.';
    renderPlayer();
    return;
  }
  const attempt = ++playbackAttempt;
  error = '';
  if (loadedTrack !== activeTrack) {
    audio.src = track.audio;
    loadedTrack = activeTrack;
  }
  requestedPlay = true;
  waiting = true;
  renderPlayer();
  try {
    await audio.play();
  } catch {
    if (attempt !== playbackAttempt) return;
    pausePlayback();
    error = 'This track couldn’t play. Try again or open it in YouTube Music.';
    renderPlayer();
  }
}

function selectMusic() {
  if (activeTrack === 1) return;
  const resume = requestedPlay || playing;
  pausePlayback();
  activeTrack = 1;
  error = '';
  renderPlayer();
  if (resume) requestPlayback();
}

function pausePlayback() {
  playbackAttempt += 1;
  requestedPlay = false;
  waiting = false;
  playing = false;
  audio.pause();
  renderPlayer();
}

function resetPlayer() {
  pausePlayback();
  audio.removeAttribute('src');
  audio.load();
  loadedTrack = null;
  error = '';
}

audio.addEventListener('playing', () => {
  if (!requestedPlay || audio.paused) return;
  playing = true;
  waiting = false;
  renderPlayer();
});
audio.addEventListener('waiting', () => {
  if (!requestedPlay || audio.paused) return;
  playing = false;
  waiting = true;
  renderPlayer();
});
audio.addEventListener('ended', pausePlayback);

document.querySelectorAll('[data-go]').forEach(button => {
  button.addEventListener('click', () => {
    const next = Number(button.dataset.go);
    if (next === 1 && !requestedPlay && !playing) requestPlayback();
    if (next === 3) selectMusic();
    showScene(next);
  });
});

envelope.addEventListener('click', () => {
  if (envelope.classList.contains('is-opening')) return;
  envelope.classList.add('is-opening');
  envelope.setAttribute('aria-disabled', 'true');
  envelopeTimer = setTimeout(() => showScene(2), showReducedMotion.matches ? 0 : 860);
});

openPlayer.addEventListener('click', () => {
  if (dock.hidden) {
    showDock(true);
    playButtons.at(-1).focus();
  } else {
    pausePlayback();
    showDock(false);
  }
});

document.querySelector('#close-player').addEventListener('click', () => {
  pausePlayback();
  showDock(false);
  openPlayer.focus();
});

playButtons.forEach(button => button.addEventListener('click', () => {
  if (requestedPlay || playing) pausePlayback();
  else requestPlayback();
}));

document.querySelector('#restart').addEventListener('click', () => {
  clearTimeout(envelopeTimer);
  envelope.classList.remove('is-opening');
  envelope.removeAttribute('aria-disabled');
  activeTrack = 0;
  resetPlayer();
  showDock(false);
  renderPlayer();
  showScene(0);
});

renderPlayer();
