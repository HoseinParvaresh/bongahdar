import './style.css';
import { AudioFX } from './audio.js';
import { state, initState, resetState, saveState, faNum, randInt, randFloat, pick } from './state.js';
import { registerGameHooks } from './bargain.js';
import {
  renderHUD,
  renderDesk,
  renderGarage,
  renderShop,
  renderWelcomeModal,
  renderNewspaperModal,
  renderContractModal,
  renderDayEndModal
} from './ui.js';

let activeScene = 'desk';
let toastTimer = null;
let adTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

function changeCash(delta) {
  state.cash += delta;
  const box = document.getElementById('cashBox');
  if (box && delta !== 0) {
    const el = document.createElement('div');
    el.className = `cash-delta ${delta > 0 ? 'pos' : 'neg'}`;
    el.textContent = `${delta > 0 ? '+' : '-'}${faNum(Math.abs(delta))} میلیون`;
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

function runAdPreview(onReward) {
  AudioFX.playSFX('click');
  const modal = document.getElementById('modalAd');
  const fill = document.getElementById('adProgressFill');
  const status = document.getElementById('adStatusText');
  fill.style.width = '0%';
  status.textContent = 'در حال پخش پیش‌نمایش تبلیغ (۲ ثانیه)...';
  modal.classList.add('open');

  const start = Date.now();
  const duration = 2000;
  clearInterval(adTimer);
  adTimer = setInterval(() => {
    const elapsed = Date.now() - start;
    fill.style.width = `${Math.min(100, (elapsed / duration) * 100)}%`;
    if (elapsed >= duration) {
      clearInterval(adTimer);
      modal.classList.remove('open');
      onReward();
    }
  }, 40);
}

function toggleMute() {
  state.audio.muted = !state.audio.muted;
  AudioFX.setMuted(state.audio.muted);
  if (!state.audio.muted) AudioFX.playSFX('click');
  saveState();
  refreshHUD();
}

function refreshHUD() {
  renderHUD({
    activeScene,
    onSwitchScene: switchScene,
    onOpenNews: () => renderNewspaperModal(false),
    onToggleMute: toggleMute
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
  if (sceneName === 'shop') renderShop({ onGoDesk: () => switchScene('desk'), onOpenReset: openResetModal });
}

function openResetModal() {
  AudioFX.playSFX('click');
  document.getElementById('modalConfirmReset').classList.add('open');
}

function handleResetConfirmed() {
  AudioFX.playSFX('click');
  document.getElementById('modalConfirmReset').classList.remove('open');
  document.getElementById('modalDayEnd').classList.remove('open');
  document.getElementById('modalContract').classList.remove('open');
  document.getElementById('modalNewspaper').classList.remove('open');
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
  renderShop({ onGoDesk: () => switchScene('desk'), onOpenReset: openResetModal });
}

function startOnboardingFlow() {
  renderWelcomeModal((chosenName) => {
    AudioFX.unlockAndStartBGM();
    state.shopName = chosenName;
    state.hasStarted = true;
    state.newspaperReadToday = false;
    saveState();
    renderAll();
    renderNewspaperModal(true);
  });
}

initState();
AudioFX.init(state.audio);

registerGameHooks({
  changeCash,
  showToast,
  spawnSparkles,
  triggerShake,
  runAdPreview,
  openContractModal: renderContractModal,
  openDayEndModal: () => renderDayEndModal(handleResetConfirmed),
  openNewspaperModal: (isMorning) => renderNewspaperModal(isMorning),
  renderAll,
  renderDesk,
  renderGarage: () => renderGarage(() => switchScene('desk')),
  renderShop: () => renderShop({ onGoDesk: () => switchScene('desk'), onOpenReset: openResetModal }),
  renderHUD: refreshHUD
});

const unlockOnce = () => {
  AudioFX.unlockAndStartBGM();
  window.removeEventListener('pointerdown', unlockOnce);
};
window.addEventListener('pointerdown', unlockOnce);

document.getElementById('btnDismissRotate').onclick = () => {
  document.getElementById('rotateOverlay').classList.add('force-hidden');
};

document.getElementById('btnConfirmResetYes').onclick = handleResetConfirmed;
document.getElementById('btnConfirmResetNo').onclick = () => {
  AudioFX.playSFX('click');
  document.getElementById('modalConfirmReset').classList.remove('open');
};

renderAll();

if (!state.hasStarted) {
  startOnboardingFlow();
} else if (state.dayEnded || state.gameOver) {
  renderDayEndModal(handleResetConfirmed);
} else if (!state.newspaperReadToday) {
  renderNewspaperModal(true);
}