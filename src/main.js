import './style.css';
import { AudioFX } from './audio.js';
import { state, initState, resetState, saveState, faMillion, randInt, randFloat, pick } from './state.js';
import { registerGameHooks, openEndOfDay } from './bargain.js';
import {
  renderHUD,
  renderDesk,
  renderGarage,
  renderShop,
  renderCollection,
  renderStore,
  renderSettingsModal,
  renderWelcomeModal,
  renderNewspaperModal,
  renderTutorialModal,
  renderContractModal,
  renderDayEndModal
} from './ui.js';

let activeScene = 'desk';
let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
}

function changeCash(delta) {
  state.cash += delta;
  const box = document.getElementById('cashBox');
  if (box && delta !== 0) {
    const el = document.createElement('div');
    el.className = `cash-delta ${delta > 0 ? 'pos' : 'neg'}`;
    el.textContent = `${delta > 0 ? '+' : '-'}${faMillion(Math.abs(delta))}`;
    box.appendChild(el);
    setTimeout(() => el.remove(), 1150);
  }
  refreshHUD();
}

function spawnSparkles() {
  const layer = document.getElementById('sparkleLayer');
  const colors = ['#fde047', '#22c55e', '#14b8a6', '#f59e0b', '#ffffff'];
  for (let i = 0; i < 18; i++) {
    const p = document.createElement('span');
    p.className = 'sparkle-particle';
    p.style.background = pick(colors);
    p.style.left = `${randInt(38, 62)}%`;
    p.style.top = `${randInt(35, 55)}%`;
    const angle = (Math.PI * 2 * i) / 18 + randFloat(-0.2, 0.2);
    const dist = randInt(75, 175);
    p.style.setProperty('--tx', `${Math.cos(angle) * dist}px`);
    p.style.setProperty('--ty', `${Math.sin(angle) * dist}px`);
    layer.appendChild(p);
    setTimeout(() => p.remove(), 900);
  }
}

function triggerShake() {
  const track = document.getElementById('patienceTrack');
  if (!track) return;
  track.classList.remove('shake-bar');
  void track.offsetWidth;
  track.classList.add('shake-bar');
}

function toggleMute() {
  state.audio.muted = !state.audio.muted;
  AudioFX.setMuted(state.audio.muted);
  if (!state.audio.muted) AudioFX.playSFX('click');
  saveState();
  refreshHUD();
}

function openSettingsModal() {
  renderSettingsModal({
    onToggleMute: toggleMute,
    onOpenTutorial: () => renderTutorialModal(),
    onOpenReset: openResetModal
  });
}

function refreshHUD() {
  renderHUD({
    activeScene,
    onSwitchScene: switchScene,
    onOpenNews: () => renderNewspaperModal(false),
    onOpenSettings: openSettingsModal
  });
}

function switchScene(sceneName) {
  activeScene = sceneName;
  AudioFX.playSFX('click');
  document.querySelectorAll('.scene').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `scene-${sceneName}`);
  });
  refreshHUD();
  if (sceneName === 'desk') renderDesk();
  if (sceneName === 'garage') renderGarage(() => switchScene('desk'));
  if (sceneName === 'shop') renderShop({ onGoDesk: () => switchScene('desk'), onOpenSettings: openSettingsModal });
  if (sceneName === 'collection') renderCollection(() => switchScene('desk'));
  if (sceneName === 'store') renderStore(() => switchScene('desk'));
}

function openResetModal() {
  AudioFX.playSFX('click');
  document.getElementById('modalConfirmReset').classList.add('open');
}

function handleResetConfirmed() {
  AudioFX.playSFX('click');
  document.getElementById('modalConfirmReset').classList.remove('open');
  document.getElementById('modalSettings').classList.remove('open');
  document.getElementById('modalDayEnd').classList.remove('open');
  document.getElementById('modalContract').classList.remove('open');
  document.getElementById('modalNewspaper').classList.remove('open');
  document.getElementById('modalTutorial').classList.remove('open');
  const checkoutEl = document.getElementById('modalStoreCheckout');
  if (checkoutEl) checkoutEl.classList.remove('open');
  resetState();
  activeScene = 'desk';
  document.querySelectorAll('.scene').forEach((sec) => sec.classList.toggle('active', sec.id === 'scene-desk'));
  renderAll();
  startOnboardingFlow();
}

function renderAll() {
  refreshHUD();
  renderDesk();
  renderGarage(() => switchScene('desk'));
  renderShop({ onGoDesk: () => switchScene('desk'), onOpenSettings: openSettingsModal });
  renderCollection(() => switchScene('desk'));
  renderStore(() => switchScene('desk'));
}

function openMorningNewspaper() {
  renderNewspaperModal(true, () => {
    if (!state.tutorialDone) {
      renderTutorialModal();
    }
  });
}

function startOnboardingFlow() {
  document.body.dataset.state = 'title';
  renderWelcomeModal((chosenName) => {
    AudioFX.unlockAndStartBGM();
    state.shopName = chosenName;
    state.hasStarted = true;
    state.newspaperReadToday = false;
    document.body.dataset.state = 'playing';
    saveState();
    renderAll();
    openMorningNewspaper();
  });
}

initState();
AudioFX.init(state.audio);

registerGameHooks({
  changeCash,
  showToast,
  spawnSparkles,
  triggerShake,
  openContractModal: renderContractModal,
  openDayEndModal: () => renderDayEndModal(handleResetConfirmed),
  openNewspaperModal: (isMorning) => (isMorning ? openMorningNewspaper() : renderNewspaperModal(false)),
  renderAll,
  renderDesk,
  renderGarage: () => renderGarage(() => switchScene('desk')),
  renderShop: () => renderShop({ onGoDesk: () => switchScene('desk'), onOpenSettings: openSettingsModal }),
  renderCollection: () => renderCollection(() => switchScene('desk')),
  renderStore: () => renderStore(() => switchScene('desk')),
  renderHUD: refreshHUD
});

const unlockOnce = () => {
  AudioFX.unlockAndStartBGM();
  window.removeEventListener('pointerdown', unlockOnce);
};
window.addEventListener('pointerdown', unlockOnce);

const settingsModalEl = document.getElementById('modalSettings');
if (settingsModalEl) {
  settingsModalEl.addEventListener('click', (e) => {
    if (e.target === settingsModalEl) {
      AudioFX.playSFX('click');
      settingsModalEl.classList.remove('open');
    }
  });
}

const checkoutModalEl = document.getElementById('modalStoreCheckout');
if (checkoutModalEl) {
  checkoutModalEl.addEventListener('click', (e) => {
    if (e.target === checkoutModalEl) {
      AudioFX.playSFX('click');
      checkoutModalEl.classList.remove('open');
    }
  });
}

document.getElementById('btnConfirmResetYes').onclick = handleResetConfirmed;
document.getElementById('btnConfirmResetNo').onclick = () => {
  AudioFX.playSFX('click');
  document.getElementById('modalConfirmReset').classList.remove('open');
};

const params = new URLSearchParams(window.location.search);
if (params.get('autostart') === '1' && !state.hasStarted) {
  state.shopName = state.shopName || 'اعتماد';
  state.hasStarted = true;
  state.newspaperReadToday = true;
  state.tutorialDone = true;
  saveState();
}

renderAll();

if (!state.hasStarted) {
  startOnboardingFlow();
} else if (state.dayEnded || state.gameOver) {
  document.body.dataset.state = state.gameOver ? 'gameover' : 'playing';
  renderDayEndModal(handleResetConfirmed);
} else if (!state.newspaperReadToday) {
  document.body.dataset.state = 'playing';
  openMorningNewspaper();
} else {
  document.body.dataset.state = 'playing';
}