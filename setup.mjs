import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const selfPath = fileURLToPath(import.meta.url);
const raw = fs.readFileSync(selfPath, 'utf8').replace(/\r\n/g, '\n');
const startTag = '/*__BONGAHDAR_PAYLOAD_START__\n';
const endTag = '\n__BONGAHDAR_PAYLOAD_END__*/';
const startIdx = raw.indexOf(startTag);
const endIdx = raw.indexOf(endTag);

if (startIdx === -1 || endIdx === -1) {
    console.error('Payload markers not found!');
    process.exit(1);
}

const payload = raw.slice(startIdx + startTag.length, endIdx);
const parts = payload.split(/^===FILE:(.+)===$/gm);

for (let i = 1; i < parts.length; i += 2) {
    const relPath = parts[i].trim();
    const content = parts[i + 1].replace(/^\n/, '').trimEnd() + '\n';
    const dir = path.dirname(relPath);
    if (dir && dir !== '.') {
        fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(relPath, content, 'utf8');
    console.log('Updated:', relPath);
}

console.log('\nDone! All v3.0 Landscape Mobile Game files installed.');
console.log('Run: npm run dev');

/*__BONGAHDAR_PAYLOAD_START__
===FILE:package.json===
{
  "name": "bongahdar",
  "version": "3.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite --host",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "howler": "^2.2.4"
  },
  "devDependencies": {
    "vite": "^6.0.0"
  }
}

===FILE:vite.config.js===
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 5173
  },
  build: {
    outDir: 'dist',
    assetsDir: 'bundle'
  }
});

===FILE:index.html===
<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <title>بنگاه‌دار</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700;800;900&display=swap" rel="stylesheet" />
</head>
<body>
  <!-- هشدار چرخش گوشی به حالت افقی <--
  <div class="rotate-overlay" id="rotateOverlay">
    <div class="rotate-box">
      <div class="rotate-phone-ico"></div>
      <h3>گوشی را افقی بچرخانید</h3>
      <p>بازی بنگاه‌دار برای تجربه بهتر در حالت افقی (Landscape) طراحی شده است.</p>
      <button class="gbtn gbtn-gold" id="btnDismissRotate">ادامه در همین حالت</button>
    </div>
  </div>

  <!-- قاب اصلی بازی موبایلی افقی <--
  <div class="game-viewport" id="appRoot">
    <div class="sparkle-layer" id="sparkleLayer"></div>

    <!-- نوار شناور بالای بازی (HUD) <--
    <header class="game-hud" id="gameHud"></header>

    <!-- صحنه اصلی بازی (بدون اسکرول کلی) <--
    <main class="game-canvas">
      <section class="scene active" id="scene-desk"></section>
      <section class="scene" id="scene-garage"></section>
      <section class="scene" id="scene-shop"></section>
    </main>

    <!-- پیام شناور سریع <--
    <div class="toast" id="toast"></div>

    <!-- مودال خوش‌آمدگویی و انتخاب اسم بنگاه <--
    <div class="modal-backdrop" id="modalWelcome">
      <div class="welcome-board" id="modalWelcomeBody"></div>
    </div>

    <!-- مودال روزنامه صبحگاهی <--
    <div class="modal-backdrop" id="modalNewspaper">
      <div class="newspaper-sheet" id="modalNewspaperBody"></div>
    </div>

    <!-- مودال قولنامه معامله <--
    <div class="modal-backdrop" id="modalContract">
      <div class="modal-paper" id="modalContractBody"></div>
    </div>

    <!-- مودال پایان روز / دخل‌وخرج / ورشکستگی <--
    <div class="modal-backdrop" id="modalDayEnd">
      <div class="modal-paper" id="modalDayEndBody"></div>
    </div>

    <!-- مودال شبیه‌ساز تبلیغ جایزه‌دار <--
    <div class="modal-backdrop" id="modalAd">
      <div class="modal-paper" style="text-align:center; max-width:420px;">
        <h3 class="modal-title">پیش‌نمایش تبلیغ جایزه‌دار</h3>
        <p style="font-size:0.8rem; font-weight:700; color:var(--ink-muted); margin:2px 0;">
          در نسخه منتشرشده روی کافه‌بازار و مایکت، اینجا یک ویدیوی کوتاه تبلیغاتی پخش می‌شود.
        </p>
        <div class="ad-progress-track">
          <div class="ad-progress-fill" id="adProgressFill"></div>
        </div>
        <div style="font-size:0.78rem; font-weight:800; color:var(--teal-dark);" id="adStatusText">در حال دریافت جایزه...</div>
      </div>
    </div>

    <!-- مودال تایید شروع مجدد <--
    <div class="modal-backdrop" id="modalConfirmReset">
      <div class="modal-paper" style="text-align:center; max-width:390px;">
        <h3 class="modal-title">شروع مجدد بازی</h3>
        <p style="margin:4px 0; font-size:0.83rem; font-weight:700; line-height:1.65;">
          کل پیشرفت و اسم بنگاه فعلی پاک می‌شود و از روز ۱ با ۴۲۰ میلیون سرمایه دوباره شروع می‌کنی. مطمئنی؟
        </p>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:6px;">
          <button class="gbtn gbtn-red" id="btnConfirmResetYes">بله، از نو!</button>
          <button class="gbtn gbtn-wood" id="btnConfirmResetNo">انصراف</button>
        </div>
      </div>
    </div>
  </div>

  <script type="module" src="/src/main.js"></script>
</body>
</html>

===FILE:src/icons.js===
import { ASSETS } from './data.js';

const INK = '#2b211a';

const SVG_ICONS = {
  cash: `<svg viewBox="0 0 32 32"><rect x="3" y="7" width="26" height="18" rx="4" fill="#22c55e" stroke="${INK}" stroke-width="2.4"/><rect x="6" y="10" width="20" height="12" rx="2" fill="#86efac" stroke="${INK}" stroke-width="1.5"/><circle cx="16" cy="16" r="4.2" fill="#facc15" stroke="${INK}" stroke-width="1.8"/><circle cx="8.5" cy="16" r="1.4" fill="${INK}"/><circle cx="23.5" cy="16" r="1.4" fill="${INK}"/></svg>`,
  star: `<svg viewBox="0 0 32 32"><polygon points="16,3 20.1,11.3 29.2,12.6 22.6,19 24.2,28.1 16,23.8 7.8,28.1 9.4,19 2.8,12.6 11.9,11.3" fill="#facc15" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/></svg>`,
  garage: `<svg viewBox="0 0 32 32"><path d="M3 13 L16 4 L29 13 V28 H3 Z" fill="#0f766e" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/><rect x="7" y="14" width="18" height="14" rx="1.5" fill="#fdf8ef" stroke="${INK}" stroke-width="2"/><line x1="7" y1="18.5" x2="25" y2="18.5" stroke="${INK}" stroke-width="1.8"/><line x1="7" y1="23" x2="25" y2="23" stroke="${INK}" stroke-width="1.8"/></svg>`,
  shop: `<svg viewBox="0 0 32 32"><rect x="5" y="12" width="22" height="16" rx="2" fill="#fdf8ef" stroke="${INK}" stroke-width="2.3"/><path d="M3 13 L6 5 H26 L29 13 Z" fill="#f59e0b" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/><rect x="12" y="18" width="8" height="10" rx="1.5" fill="#0f766e" stroke="${INK}" stroke-width="2"/></svg>`,
  news: `<svg viewBox="0 0 32 32"><rect x="4" y="5" width="24" height="22" rx="3" fill="#f5ecd9" stroke="${INK}" stroke-width="2.3"/><rect x="8" y="9" width="16" height="4" rx="1" fill="#2b211a"/><rect x="8" y="15.5" width="7" height="7" rx="1" fill="#0f766e" stroke="${INK}" stroke-width="1.5"/><line x1="17" y1="16.5" x2="24" y2="16.5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><line x1="17" y1="20.5" x2="24" y2="20.5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></svg>`,
  sound_on: `<svg viewBox="0 0 32 32"><path d="M5 12 H11 L19 6 V26 L11 20 H5 Z" fill="#f59e0b" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M23 11 Q27 16 23 21" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><path d="M26 8 Q31 16 26 24" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/></svg>`,
  sound_off: `<svg viewBox="0 0 32 32"><path d="M5 12 H11 L19 6 V26 L11 20 H5 Z" fill="#cbd5e1" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><line x1="22" y1="12" x2="29" y2="20" stroke="#dc2626" stroke-width="2.8" stroke-linecap="round"/><line x1="29" y1="12" x2="22" y2="20" stroke="#dc2626" stroke-width="2.8" stroke-linecap="round"/></svg>`,
  key: `<svg viewBox="0 0 32 32"><circle cx="11" cy="16" r="6.5" fill="#facc15" stroke="${INK}" stroke-width="2.3"/><circle cx="11" cy="16" r="2.2" fill="${INK}"/><path d="M17.5 16 H29 V21 H25 V18.5 H22 V21 H19 V16" fill="#facc15" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/></svg>`,
  inspect: `<svg viewBox="0 0 32 32"><circle cx="14" cy="14" r="8.5" fill="#bae6fd" stroke="${INK}" stroke-width="2.5"/><path d="M20.5 20.5 L28 28" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M10.5 11.5 Q12 9 15 9.5" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  confront: `<svg viewBox="0 0 32 32"><polygon points="16,3 29,26 3,26" fill="#ef4444" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><rect x="14.6" y="10.5" width="2.8" height="8" rx="1.2" fill="#ffffff"/><circle cx="16" cy="22" r="1.7" fill="#ffffff"/></svg>`,
  wash: `<svg viewBox="0 0 32 32"><path d="M16 4 C16 4 7 14 7 20 A9 9 0 0 0 25 20 C25 14 16 4 16 4 Z" fill="#38bdf8" stroke="${INK}" stroke-width="2.3"/><path d="M12 19 A4 4 0 0 0 15 23" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/><polygon points="26,5 27.3,8 30,9.3 27.3,10.6 26,13.6 24.7,10.6 22,9.3 24.7,8" fill="#facc15" stroke="${INK}" stroke-width="1.2"/></svg>`,
  repair: `<svg viewBox="0 0 32 32"><path d="M22.5 5.5 A6.5 6.5 0 0 0 15 14 L6.5 22.5 A2.5 2.5 0 0 0 10 26 L18.5 17.5 A6.5 6.5 0 0 0 27 10 L23 13 L20 10 Z" fill="#cbd5e1" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/></svg>`,
  tea: `<svg viewBox="0 0 32 32"><path d="M9 11 Q11 17 10 22 H22 Q21 17 23 11 Z" fill="#b45309" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="16" cy="24.5" rx="10" ry="2.8" fill="#f5ecd9" stroke="${INK}" stroke-width="2"/><path d="M13 6 Q15 4 13 2 M19 7 Q21 5 19 3" fill="none" stroke="#9ca3af" stroke-width="2" stroke-linecap="round"/></svg>`,
  deal: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#16a34a" stroke="${INK}" stroke-width="2.4"/><path d="M10 16.5 L14.2 20.7 L22.5 11.5" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  moon: `<svg viewBox="0 0 32 32"><path d="M22 6 A11 11 0 1 0 26 22 A8.5 8.5 0 1 1 22 6 Z" fill="#facc15" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/></svg>`,
  calendar: `<svg viewBox="0 0 32 32"><rect x="4" y="6" width="24" height="22" rx="3" fill="#fdf8ef" stroke="${INK}" stroke-width="2.3"/><rect x="4" y="6" width="24" height="7" rx="2" fill="#dc2626" stroke="${INK}" stroke-width="2.2"/><line x1="10" y1="3.5" x2="10" y2="8.5" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><line x1="22" y1="3.5" x2="22" y2="8.5" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><circle cx="12" cy="19" r="1.8" fill="${INK}"/><circle cx="20" cy="19" r="1.8" fill="${INK}"/></svg>`,
  ad: `<svg viewBox="0 0 32 32"><rect x="4" y="6" width="24" height="20" rx="4" fill="#facc15" stroke="${INK}" stroke-width="2.3"/><polygon points="13,11 22,16 13,21" fill="${INK}"/></svg>`,
  desk: `<svg viewBox="0 0 32 32"><rect x="4" y="13" width="24" height="5" rx="2" fill="#b45309" stroke="${INK}" stroke-width="2.2"/><rect x="7" y="18" width="4" height="10" fill="#78350f" stroke="${INK}" stroke-width="2"/><rect x="21" y="18" width="4" height="10" fill="#78350f" stroke="${INK}" stroke-width="2"/><rect x="11" y="6" width="10" height="7" rx="1.5" fill="#fdf8ef" stroke="${INK}" stroke-width="2"/></svg>`,
  close: `<svg viewBox="0 0 32 32"><line x1="8" y1="8" x2="24" y2="24" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><line x1="24" y1="8" x2="8" y2="24" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/></svg>`
};

export function icon(name, cls = '') {
  const svg = SVG_ICONS[name] || SVG_ICONS.star;
  const src = ASSETS.icon(name);
  return `<span class="game-icon ${cls}"><img src="${src}" alt="" onload="this.style.display='block';this.nextElementSibling.style.display='none';" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" style="display:none;" />${svg}</span>`;
}

===FILE:src/style.css===
:root {
  --bg-outer: #140e0a;
  --wood-dark: #2a1c14;
  --wood-mid: #4a3122;
  --wood-light: #724d36;
  --brass: #d97706;
  --gold: #f59e0b;
  --gold-bright: #fde047;
  --gold-soft: #fef3c7;
  --teal-main: #0f766e;
  --teal-dark: #115e59;
  --teal-soft: #ccfbf1;
  --paper: #fdf6e7;
  --paper-dark: #efe2c8;
  --paper-news: #f4ebd8;
  --ink: #2b211a;
  --ink-muted: #665447;
  --green: #15803d;
  --green-bg: #dcfce7;
  --red: #b91c1c;
  --red-bg: #fee2e2;
  --orange: #c2410c;
  --orange-bg: #ffedd5;
  --purple: #6d28d9;
  --purple-bg: #ede9fe;
}

* {
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}

html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100dvh;
  overflow: hidden;
  font-family: 'Vazirmatn', Tahoma, system-ui, sans-serif;
  background-color: var(--bg-outer);
  background-image:
    radial-gradient(circle at 20% 25%, rgba(245, 158, 11, 0.16), transparent 45%),
    radial-gradient(circle at 80% 80%, rgba(15, 118, 110, 0.18), transparent 45%);
  color: var(--ink);
  display: flex;
  align-items: center;
  justify-content: center;
}

.game-viewport {
  width: 100vw;
  height: 100dvh;
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #231812;
}

@media (min-width: 980px) and (min-height: 600px) {
  .game-viewport {
    width: min(96vw, 980px);
    height: min(92dvh, 575px);
    border-radius: 24px;
    border: 5px solid var(--wood-mid);
    outline: 3px solid #090604;
    box-shadow: 0 28px 80px rgba(0, 0, 0, 0.78);
  }
}

.rotate-overlay {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 999;
  background: rgba(18, 12, 8, 0.94);
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.rotate-overlay.force-hidden {
  display: none !important;
}

@media (max-width: 640px) and (orientation: portrait) {
  .rotate-overlay {
    display: flex;
  }
}

.rotate-box {
  background: var(--paper);
  border: 3px solid var(--ink);
  border-radius: 20px;
  padding: 22px 18px;
  text-align: center;
  max-width: 310px;
  box-shadow: 0 8px 0 var(--ink);
}

.rotate-phone-ico {
  width: 44px;
  height: 70px;
  margin: 0 auto 12px;
  border: 4px solid var(--ink);
  border-radius: 10px;
  background: var(--teal-soft);
  animation: rotateHint 2s ease-in-out infinite;
}

@keyframes rotateHint {
  0%, 20% { transform: rotate(0deg); }
  55%, 80% { transform: rotate(-90deg); }
  100% { transform: rotate(0deg); }
}

.game-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.25em;
  height: 1.25em;
  flex-shrink: 0;
  vertical-align: middle;
}

.game-icon.lg {
  width: 1.55em;
  height: 1.55em;
}

.game-icon img,
.game-icon svg {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.game-hud {
  height: 54px;
  flex-shrink: 0;
  background: linear-gradient(180deg, #4b3122 0%, #2d1d14 100%);
  border-bottom: 3px solid var(--ink);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.4), inset 0 2px 0 rgba(255, 224, 178, 0.22);
  padding: 0 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  z-index: 30;
}

.hud-group {
  display: flex;
  align-items: center;
  gap: 6px;
}

.shop-sign-pill {
  background: linear-gradient(180deg, #fde68a 0%, #f59e0b 100%);
  color: var(--ink);
  border: 2.5px solid var(--ink);
  border-radius: 12px;
  padding: 4px 10px;
  font-size: 0.8rem;
  font-weight: 900;
  box-shadow: 0 3px 0 var(--ink), inset 0 2px 0 rgba(255, 255, 255, 0.55);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 185px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.hud-badge {
  background: linear-gradient(180deg, #3c271b 0%, #23160f 100%);
  color: var(--paper);
  border: 2px solid #724d36;
  border-radius: 11px;
  padding: 4px 9px;
  font-size: 0.75rem;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
}

.cash-pill {
  position: relative;
  background: linear-gradient(180deg, #16a34a 0%, #15803d 100%);
  color: #ffffff;
  border: 2.5px solid var(--ink);
  border-radius: 12px;
  padding: 4px 11px;
  font-size: 0.85rem;
  font-weight: 900;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  box-shadow: 0 3px 0 var(--ink), inset 0 2px 0 rgba(255, 255, 255, 0.35);
  white-space: nowrap;
}

.cash-delta {
  position: absolute;
  left: 50%;
  top: 105%;
  transform: translateX(-50%);
  font-size: 0.78rem;
  font-weight: 900;
  padding: 2px 9px;
  border-radius: 999px;
  border: 2px solid var(--ink);
  white-space: nowrap;
  pointer-events: none;
  z-index: 90;
  animation: floatDelta 1.15s ease-out forwards;
}
.cash-delta.pos { background: var(--green-bg); color: var(--green); }
.cash-delta.neg { background: var(--red-bg); color: var(--red); }

@keyframes floatDelta {
  0% { opacity: 0; transform: translate(-50%, 0) scale(0.8); }
  20% { opacity: 1; transform: translate(-50%, 4px) scale(1.06); }
  100% { opacity: 0; transform: translate(-50%, 32px) scale(0.95); }
}

.hud-nav-btn {
  position: relative;
  font-family: inherit;
  background: linear-gradient(180deg, #fdf6e7 0%, #e7d5b5 100%);
  color: var(--ink);
  border: 2.5px solid var(--ink);
  border-radius: 11px;
  padding: 4px 9px;
  font-size: 0.74rem;
  font-weight: 900;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  box-shadow: 0 3px 0 var(--ink), inset 0 2px 0 rgba(255, 255, 255, 0.65);
  transition: transform 0.08s ease;
}
.hud-nav-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 var(--ink); }
.hud-nav-btn.active {
  background: linear-gradient(180deg, #2dd4bf 0%, #0f766e 100%);
  color: #ffffff;
}
.hud-nav-btn.icon-only { padding: 5px 7px; }

.hud-count-dot {
  position: absolute;
  top: -7px;
  left: -6px;
  min-width: 19px;
  height: 19px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--gold);
  color: var(--ink);
  border: 2px solid var(--ink);
  font-size: 0.67rem;
  font-weight: 900;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.game-canvas {
  flex: 1;
  min-height: 0;
  position: relative;
  overflow: hidden;
}

.scene {
  position: absolute;
  inset: 0;
  display: none;
  overflow: hidden;
}
.scene.active {
  display: flex;
  animation: fadeScene 0.18s ease;
}

@keyframes fadeScene {
  from { opacity: 0.4; }
  to { opacity: 1; }
}

.desk-scene {
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center bottom;
  display: flex;
  align-items: stretch;
  position: relative;
}

.desk-scene::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(20, 12, 7, 0.22) 0%, rgba(20, 12, 7, 0) 30%, rgba(20, 12, 7, 0.46) 100%);
  pointer-events: none;
}

.showroom-floor {
  flex: 1.45;
  min-width: 0;
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 9px 12px 10px;
}

.floor-top-strip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.deal-pill {
  background: linear-gradient(180deg, #fef3c7 0%, #f59e0b 100%);
  color: var(--ink);
  border: 2.5px solid var(--ink);
  border-radius: 999px;
  padding: 3px 11px;
  font-size: 0.74rem;
  font-weight: 900;
  box-shadow: 0 3px 0 var(--ink);
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.deal-pill.buy {
  background: linear-gradient(180deg, #99f6e4 0%, #0f766e 100%);
  color: #ffffff;
}

.car-plate-pill {
  background: rgba(253, 246, 231, 0.95);
  border: 2.5px solid var(--ink);
  border-radius: 12px;
  padding: 3px 11px;
  font-size: 0.78rem;
  font-weight: 900;
  color: var(--wood-dark);
  box-shadow: 0 3px 0 var(--ink);
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.plate-sep { opacity: 0.4; }

.washed-tag {
  background: #e0f2fe;
  color: #0369a1;
  border: 1.5px solid var(--ink);
  border-radius: 999px;
  padding: 1px 7px;
  font-size: 0.67rem;
  font-weight: 900;
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.stage-middle {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 6px;
  position: relative;
  padding-bottom: 4px;
}

.char-zone {
  width: 39%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  position: relative;
}

.speech-bubble {
  background: #ffffff;
  border: 2.5px solid var(--ink);
  border-radius: 14px;
  padding: 6px 10px;
  font-size: 0.74rem;
  font-weight: 800;
  line-height: 1.48;
  color: var(--ink);
  box-shadow: 0 4px 0 rgba(43, 33, 26, 0.85);
  position: relative;
  margin-bottom: 6px;
  max-width: 100%;
  animation: popBubble 0.22s ease;
}

.speech-bubble::after {
  content: '';
  position: absolute;
  bottom: -9px;
  right: 26%;
  border-width: 9px 8px 0 8px;
  border-style: solid;
  border-color: var(--ink) transparent transparent transparent;
}

@keyframes popBubble {
  0% { opacity: 0; transform: translateY(6px) scale(0.94); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

.char-sprite {
  height: clamp(128px, 34dvh, 195px);
  width: auto;
  max-width: 100%;
  object-fit: contain;
  object-position: bottom center;
  filter: drop-shadow(0 8px 6px rgba(18, 10, 6, 0.52));
}
.char-sprite.shock-bounce {
  animation: shockAnim 0.45s ease;
}

@keyframes shockAnim {
  0% { transform: scale(1); }
  30% { transform: scale(1.1) rotate(-5deg); }
  65% { transform: scale(1.05) rotate(4deg); }
  100% { transform: scale(1); }
}

.char-nameplate {
  width: 100%;
  max-width: 215px;
  background: rgba(42, 28, 20, 0.92);
  color: var(--paper);
  border: 2px solid var(--ink);
  border-radius: 11px;
  padding: 4px 8px;
  margin-top: -8px;
  position: relative;
  z-index: 4;
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.45);
}

.nameplate-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  font-size: 0.72rem;
  font-weight: 900;
}

.arch-pill {
  font-size: 0.62rem;
  padding: 1px 6px;
  border-radius: 6px;
  background: rgba(253, 246, 231, 0.16);
  color: #fde68a;
}
.arch-pill.vip { background: var(--purple); color: #ffffff; }

.patience-row {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 3px;
  font-size: 0.63rem;
  font-weight: 800;
  color: #e7d8c3;
}

.patience-track {
  flex: 1;
  height: 9px;
  background: #1a110b;
  border: 1.5px solid #8a654a;
  border-radius: 999px;
  overflow: hidden;
}

.patience-fill {
  height: 100%;
  transition: width 0.26s ease, background-color 0.26s ease;
}

.shake-bar { animation: shakeAnim 0.42s ease; }
@keyframes shakeAnim {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(4px); }
}

.car-zone {
  width: 60%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  position: relative;
}

.car-sprite-wrap {
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  position: relative;
}

.car-sprite {
  width: 100%;
  max-width: 340px;
  max-height: clamp(130px, 36dvh, 210px);
  object-fit: contain;
  filter: drop-shadow(0 12px 7px rgba(15, 9, 5, 0.55));
}

.car-sprite-wrap.washed::before,
.car-sprite-wrap.washed::after {
  content: '';
  position: absolute;
  width: 18px;
  height: 18px;
  background: radial-gradient(circle, #ffffff 0%, #fde047 45%, transparent 72%);
  border-radius: 50%;
  animation: twinkle 1.4s ease-in-out infinite;
  pointer-events: none;
}
.car-sprite-wrap.washed::before { top: 14%; left: 22%; }
.car-sprite-wrap.washed::after { top: 28%; right: 20%; animation-delay: 0.7s; }

@keyframes twinkle {
  0%, 100% { opacity: 0.2; transform: scale(0.6); }
  50% { opacity: 1; transform: scale(1.35); }
}

.floor-bottom-bar {
  background: rgba(253, 246, 231, 0.94);
  border: 2.5px solid var(--ink);
  border-radius: 13px;
  padding: 6px 9px;
  box-shadow: 0 3px 0 var(--ink);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.inspect-tools {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  flex: 1;
}

.badge-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
}

.status-badge {
  font-size: 0.67rem;
  font-weight: 800;
  padding: 2px 7px;
  border-radius: 7px;
  border: 1.5px solid var(--ink);
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.status-badge.ok { background: var(--green-bg); color: var(--green); }
.status-badge.bad { background: var(--red-bg); color: var(--red); }
.status-badge.warn { background: var(--orange-bg); color: var(--orange); }
.status-badge.unk { background: #e7e5e4; color: #44403c; }

.bargain-console {
  width: clamp(255px, 34%, 325px);
  flex-shrink: 0;
  position: relative;
  z-index: 5;
  background: linear-gradient(180deg, #4b3223 0%, #2c1d14 100%);
  border-right: 3.5px solid var(--ink);
  box-shadow: 4px 0 18px rgba(0, 0, 0, 0.45);
  padding: 10px;
  display: flex;
  flex-direction: column;
}

.clipboard-sheet {
  flex: 1;
  background: linear-gradient(180deg, #fffdf8 0%, #f5ead4 100%);
  border: 2.5px solid var(--ink);
  border-radius: 15px;
  box-shadow: inset 0 2px 0 #ffffff, 0 4px 0 rgba(0, 0, 0, 0.35);
  padding: 10px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 8px;
  overflow-y: auto;
}

.offer-banner {
  background: linear-gradient(180deg, #3a261b 0%, #241710 100%);
  color: var(--paper);
  border: 2px solid var(--ink);
  border-radius: 11px;
  padding: 7px 10px;
  text-align: center;
}
.offer-label { font-size: 0.7rem; color: #dfd0b8; font-weight: 700; display: block; }
.offer-amount { font-size: 1.15rem; font-weight: 900; color: var(--gold-bright); }

.my-offer-box {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
.my-offer-caption { font-size: 0.72rem; font-weight: 800; color: var(--ink-muted); }
.my-offer-num { font-size: 1.18rem; font-weight: 900; color: var(--teal-dark); }

.profit-chip {
  font-size: 0.68rem;
  font-weight: 900;
  padding: 2px 9px;
  border-radius: 999px;
  border: 1.5px solid var(--ink);
}
.profit-chip.pos { background: var(--green-bg); color: var(--green); }
.profit-chip.neg { background: var(--red-bg); color: var(--red); }
.profit-chip.zero { background: #e5e7eb; color: #374151; }

.gradient-slider-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
  direction: ltr;
  padding: 2px 0;
}

input[type="range"].gradient-slider {
  width: 100%;
  -webkit-appearance: none;
  appearance: none;
  height: 18px;
  border-radius: 999px;
  border: 2.5px solid var(--ink);
  background: linear-gradient(90deg, #dc2626 0%, #f59e0b 50%, #16a34a 100%);
  box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.25), 0 2px 0 var(--ink);
  outline: none;
  cursor: pointer;
}

input[type="range"].gradient-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #ffffff 0%, #fde68a 45%, #d97706 100%);
  border: 3px solid var(--ink);
  box-shadow: 0 3px 0 var(--ink);
  cursor: pointer;
}

input[type="range"].gradient-slider::-moz-range-thumb {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #ffffff 0%, #fde68a 45%, #d97706 100%);
  border: 3px solid var(--ink);
  box-shadow: 0 3px 0 var(--ink);
  cursor: pointer;
}

.slider-bounds {
  display: flex;
  justify-content: space-between;
  font-size: 0.68rem;
  font-weight: 800;
  color: var(--ink-muted);
}

.hint-warn {
  background: var(--red-bg);
  color: var(--red);
  border: 1.5px solid #ef4444;
  border-radius: 8px;
  padding: 4px 7px;
  font-size: 0.69rem;
  font-weight: 800;
  text-align: center;
}

.console-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.console-row-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.gbtn {
  font-family: inherit;
  font-weight: 900;
  font-size: 0.79rem;
  padding: 8px 10px;
  border-radius: 12px;
  border: 2.5px solid var(--ink);
  box-shadow: 0 4px 0 var(--ink), inset 0 2px 0 rgba(255, 255, 255, 0.35);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: transform 0.08s ease, box-shadow 0.08s ease;
}
.gbtn:active:not(:disabled) {
  transform: translateY(3px);
  box-shadow: 0 1px 0 var(--ink);
}
.gbtn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: 0 1px 0 var(--ink);
}

.gbtn-sm { font-size: 0.71rem; padding: 5px 8px; border-radius: 9px; box-shadow: 0 2.5px 0 var(--ink), inset 0 1.5px 0 rgba(255, 255, 255, 0.35); }
.gbtn-teal { background: linear-gradient(180deg, #14b8a6 0%, #0f766e 100%); color: #ffffff; }
.gbtn-green { background: linear-gradient(180deg, #22c55e 0%, #15803d 100%); color: #ffffff; }
.gbtn-gold { background: linear-gradient(180deg, #fde047 0%, #f59e0b 100%); color: var(--ink); }
.gbtn-red { background: linear-gradient(180deg, #ef4444 0%, #b91c1c 100%); color: #ffffff; }
.gbtn-wood { background: linear-gradient(180deg, #f3e4c8 0%, #d8be96 100%); color: var(--ink); }

.gbtn-confront {
  background: linear-gradient(180deg, #fb7185 0%, #dc2626 100%);
  color: #ffffff;
  animation: pulseBtn 1.3s ease-in-out infinite;
}

@keyframes pulseBtn {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.03); }
}

.angry-stamp {
  position: absolute;
  top: 40%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(-14deg);
  border: 4px solid var(--red);
  color: var(--red);
  background: rgba(254, 226, 226, 0.95);
  padding: 5px 18px;
  border-radius: 12px;
  font-size: 1.45rem;
  font-weight: 900;
  z-index: 16;
  pointer-events: none;
  box-shadow: 0 5px 16px rgba(0, 0, 0, 0.35);
  animation: stampSlam 0.36s cubic-bezier(0.18, 0.89, 0.32, 1.28);
}

@keyframes stampSlam {
  0% { opacity: 0; transform: translate(-50%, -50%) rotate(-28deg) scale(2.2); }
  100% { opacity: 1; transform: translate(-50%, -50%) rotate(-14deg) scale(1); }
}

.full-panel-scene {
  width: 100%;
  height: 100%;
  background: linear-gradient(180deg, #3d281c 0%, #261810 100%);
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-y: auto;
}

.scene-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--gold-bright);
  border-bottom: 2px solid rgba(253, 246, 231, 0.18);
  padding-bottom: 6px;
}

.scene-header h2 {
  margin: 0;
  font-size: 1rem;
  font-weight: 900;
  display: flex;
  align-items: center;
  gap: 7px;
}

.garage-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 10px;
}

.game-card {
  background: linear-gradient(180deg, #fffdf8 0%, #f3e6cc 100%);
  border: 2.5px solid var(--ink);
  border-radius: 15px;
  box-shadow: 0 4px 0 var(--ink);
  padding: 10px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.garage-top { display: flex; align-items: center; gap: 10px; }
.garage-thumb {
  width: 124px;
  height: 76px;
  flex-shrink: 0;
  border-radius: 11px;
  border: 2px solid var(--ink);
  background: linear-gradient(180deg, #e7f3f1 0%, #f7efe0 68%, #c9b594 68%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 4px;
}
.garage-thumb img { width: 100%; height: 100%; object-fit: contain; }

.garage-money-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
  font-weight: 800;
  background: var(--paper-dark);
  border-radius: 8px;
  padding: 4px 8px;
}

.upgrade-row { display: flex; flex-wrap: wrap; gap: 5px; }
.upgrade-row .gbtn { flex: 1 1 46%; }

.shop-columns {
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 10px;
  align-items: start;
}

.upgrade-item {
  background: var(--paper-dark);
  border: 2px solid var(--ink);
  border-radius: 11px;
  padding: 7px 9px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.upgrade-item.owned { background: var(--green-bg); border-color: var(--green); }
.upgrade-title { font-size: 0.8rem; font-weight: 900; color: var(--wood-dark); display: block; }
.upgrade-desc { font-size: 0.68rem; font-weight: 700; color: var(--ink-muted); }

.stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.stat-box {
  background: var(--paper-dark);
  border: 1.5px solid var(--ink);
  border-radius: 10px;
  padding: 6px;
  text-align: center;
}
.stat-label { font-size: 0.67rem; color: var(--ink-muted); font-weight: 700; }
.stat-val { font-size: 0.92rem; font-weight: 900; color: var(--wood-dark); }

.volume-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.75rem;
  font-weight: 800;
  padding: 3px 0;
}
.volume-row input[type="range"] { width: 120px; accent-color: var(--teal-main); }

.modal-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(15, 9, 5, 0.78);
  backdrop-filter: blur(3px);
  display: none;
  align-items: center;
  justify-content: center;
  padding: 14px;
  z-index: 60;
}
.modal-backdrop.open { display: flex; animation: fadeScene 0.18s ease; }

.welcome-board {
  width: 100%;
  max-width: 520px;
  background: linear-gradient(180deg, #4b3122 0%, #2a1b13 100%);
  border: 3.5px solid var(--ink);
  border-radius: 22px;
  box-shadow: 0 12px 0 rgba(0, 0, 0, 0.55);
  padding: 18px 20px;
  color: var(--paper);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 11px;
  text-align: center;
}

.signboard-preview {
  width: 100%;
  background: linear-gradient(180deg, #0f766e 0%, #115e59 100%);
  border: 4px solid var(--gold);
  outline: 3px solid var(--ink);
  border-radius: 14px;
  padding: 11px 16px;
  box-shadow: 0 6px 14px rgba(0, 0, 0, 0.45);
}
.signboard-sub { font-size: 0.7rem; color: #99f6e4; font-weight: 700; letter-spacing: 0.5px; }
.signboard-main { font-size: 1.35rem; font-weight: 900; color: var(--gold-bright); text-shadow: 0 2px 0 #140d09; margin-top: 2px; }

.shop-name-input {
  width: 100%;
  max-width: 340px;
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 800;
  text-align: center;
  padding: 9px 12px;
  border-radius: 12px;
  border: 2.5px solid var(--ink);
  background: var(--paper);
  color: var(--ink);
  outline: none;
  user-select: text;
}
.shop-name-input:focus { border-color: var(--gold); }

.name-chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.name-chip {
  font-family: inherit;
  font-size: 0.72rem;
  font-weight: 800;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1.5px solid var(--gold);
  background: rgba(253, 246, 231, 0.12);
  color: #fde68a;
  cursor: pointer;
}

.newspaper-sheet {
  width: 100%;
  max-width: 720px;
  max-height: 94%;
  overflow-y: auto;
  background: var(--paper-news);
  background-image: radial-gradient(rgba(43, 33, 26, 0.05) 1px, transparent 0);
  background-size: 14px 14px;
  border: 3px solid var(--ink);
  border-radius: 10px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.65), 6px 6px 0 #d5c5a8;
  padding: 13px 16px;
  color: var(--ink);
  display: flex;
  flex-direction: column;
  gap: 9px;
  animation: newsOpen 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes newsOpen {
  0% { opacity: 0; transform: scale(0.9) rotate(-2deg); }
  100% { opacity: 1; transform: scale(1) rotate(0deg); }
}

.news-masthead {
  border-top: 4px double var(--ink);
  border-bottom: 4px double var(--ink);
  padding: 5px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.news-title-main { font-size: 1.3rem; font-weight: 900; letter-spacing: -0.3px; }
.news-meta { font-size: 0.7rem; font-weight: 800; color: var(--ink-muted); }

.news-body-grid {
  display: grid;
  grid-template-columns: 1.45fr 1fr;
  gap: 12px;
}

.news-main-col {
  border-left: 2px solid rgba(43, 33, 26, 0.25);
  padding-left: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.news-headline {
  font-size: 1.05rem;
  font-weight: 900;
  line-height: 1.4;
  margin: 0;
  color: #1c120d;
}
.news-subhead { font-size: 0.74rem; font-weight: 800; color: var(--red); margin: 0; }
.news-article { font-size: 0.76rem; font-weight: 600; line-height: 1.65; margin: 0; color: #3d2e24; }

.news-effect-stamp {
  margin-top: auto;
  background: var(--gold-soft);
  border: 2px dashed var(--wood-dark);
  border-radius: 8px;
  padding: 6px 9px;
  font-size: 0.74rem;
  font-weight: 900;
  color: var(--wood-dark);
}

.news-side-col {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.market-board {
  background: #ebe0c9;
  border: 2px solid var(--ink);
  border-radius: 8px;
  padding: 7px 9px;
}
.market-board-title {
  font-size: 0.73rem;
  font-weight: 900;
  border-bottom: 1.5px solid var(--ink);
  padding-bottom: 3px;
  margin-bottom: 5px;
}
.market-row {
  display: flex;
  justify-content: space-between;
  font-size: 0.72rem;
  font-weight: 800;
  padding: 2px 0;
}

.news-rumor-box {
  background: #ffffff;
  border: 1.5px solid var(--ink);
  border-radius: 8px;
  padding: 6px 8px;
  font-size: 0.7rem;
  font-weight: 700;
  line-height: 1.55;
}

.news-classified {
  border: 2px dotted var(--teal-dark);
  background: #f0fdfa;
  border-radius: 8px;
  padding: 5px 8px;
  font-size: 0.69rem;
  font-weight: 800;
  color: var(--teal-dark);
  text-align: center;
}

.modal-paper {
  width: 100%;
  max-width: 460px;
  max-height: 92%;
  overflow-y: auto;
  background: var(--paper);
  background-image: repeating-linear-gradient(180deg, transparent 0 26px, rgba(180, 156, 120, 0.16) 26px 27px);
  border: 3px solid var(--ink);
  border-radius: 18px;
  box-shadow: 0 10px 0 rgba(15, 9, 5, 0.6);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.modal-title {
  text-align: center;
  font-size: 1rem;
  font-weight: 900;
  color: var(--wood-dark);
  border-bottom: 2px double var(--wood-light);
  padding-bottom: 6px;
  margin: 0;
}

.contract-stamp {
  align-self: center;
  border: 3.5px solid var(--green);
  color: var(--green);
  background: rgba(220, 252, 231, 0.92);
  padding: 3px 18px;
  border-radius: 10px;
  font-size: 1.15rem;
  font-weight: 900;
  transform: rotate(-8deg);
  animation: contractStampAnim 0.36s cubic-bezier(0.18, 0.89, 0.32, 1.28);
}
.contract-stamp.sold {
  border-color: var(--teal-dark);
  color: var(--teal-dark);
  background: rgba(204, 251, 241, 0.92);
}

@keyframes contractStampAnim {
  0% { opacity: 0; transform: rotate(-24deg) scale(2); }
  100% { opacity: 1; transform: rotate(-8deg) scale(1); }
}

.ledger-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.79rem;
  font-weight: 700;
  padding: 3px 2px;
  border-bottom: 1px dashed #cbb89d;
}
.ledger-row.total {
  border-top: 2px solid var(--ink);
  border-bottom: none;
  padding-top: 7px;
  font-size: 0.9rem;
  font-weight: 900;
}

.ad-progress-track {
  width: 100%;
  height: 15px;
  background: #e2d5bf;
  border: 2px solid var(--ink);
  border-radius: 999px;
  overflow: hidden;
}
.ad-progress-fill {
  height: 100%;
  width: 0%;
  background: linear-gradient(90deg, var(--teal-main), var(--gold));
  transition: width 0.05s linear;
}

.missing-asset-box {
  background: rgba(254, 226, 226, 0.92);
  border: 2px dashed var(--red);
  color: var(--red);
  border-radius: 10px;
  padding: 6px;
  font-size: 0.65rem;
  font-weight: 800;
  text-align: center;
  direction: ltr;
}

.sparkle-layer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 85; }
.sparkle-particle {
  position: absolute;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid var(--ink);
  animation: burstOut 0.85s ease-out forwards;
}

@keyframes burstOut {
  0% { opacity: 1; transform: translate(0, 0) scale(0.5); }
  100% { opacity: 0; transform: translate(var(--tx), var(--ty)) scale(1.25); }
}

.toast {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%) translateY(18px);
  background: var(--wood-dark);
  color: var(--paper);
  border: 2.5px solid var(--gold);
  border-radius: 999px;
  padding: 6px 16px;
  font-size: 0.76rem;
  font-weight: 800;
  opacity: 0;
  pointer-events: none;
  transition: all 0.22s ease;
  z-index: 95;
  white-space: nowrap;
  max-width: 90%;
  overflow: hidden;
  text-overflow: ellipsis;
}
.toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

===FILE:src/data.js===
export const STORAGE_KEY = 'bongahdar_v3_landscape_save';
export const STARTING_CASH = 420;
export const BASE_INSPECT_COST = 10;
export const BASE_WASH_COST = 8;
export const WASH_BONUS = 26;
export const LOAN_AMOUNT = 150;
export const LOAN_REPAY = 175;

export const ASSETS = {
  car: (id) => `./assets/cars/${id}.png`,
  character: (id, mood) => `./assets/characters/${id}_${mood}.png`,
  background: (level) => `./assets/backgrounds/bg_shop_lv${level}.jpg`,
  icon: (name) => `./assets/icons/${name}.png`,
  bgm: './assets/audio/bgm/bgm_main.mp3',
  sfx: (name) => `./assets/audio/sfx/${name}.mp3`,
  voice: (charId, key) => `./assets/audio/voices/${charId}_${key}.mp3`
};

export const CAR_MODELS = [
  { id: 'peykan', name: 'پیکان جوانان', tier: 1, basePrice: 195, minYear: 1380, maxYear: 1384, colorName: 'کلاسیک' },
  { id: 'pride131', name: 'پراید ۱۳۱', tier: 1, basePrice: 295, minYear: 1392, maxYear: 1399, colorName: 'سفید' },
  { id: 'tiba', name: 'تیبا', tier: 1, basePrice: 365, minYear: 1395, maxYear: 1401, colorName: 'نقره‌ای' },
  { id: 'peugeot405', name: 'پژو ۴۰۵', tier: 1, basePrice: 440, minYear: 1391, maxYear: 1399, colorName: 'نقره‌ای' },
  { id: 'peugeot206', name: 'پژو ۲۰۶', tier: 2, basePrice: 570, minYear: 1395, maxYear: 1402, colorName: 'سفید' },
  { id: 'dena', name: 'دنا پلاس', tier: 2, basePrice: 790, minYear: 1398, maxYear: 1403, colorName: 'مشکی' },
  { id: 'tiggo', name: 'تیگو ۷ پرو', tier: 3, basePrice: 1380, minYear: 1400, maxYear: 1404, colorName: 'نوک‌مدادی' },
  { id: 'santafe', name: 'هیوندای سانتافه', tier: 3, basePrice: 2150, minYear: 1394, maxYear: 1397, colorName: 'سفید صدفی' }
];

export const DEFECT_POOL = [
  { id: 'chassis', label: 'شاسی جلو جوش‌خورده', multiplier: 0.72, repairable: false, repairCost: 0, engineClue: false },
  { id: 'repaint', label: 'دوررنگ و بتونه‌دار', multiplier: 0.80, repairable: true, repairCost: 30, engineClue: false },
  { id: 'odometer', label: 'کیلومتر کم‌شده', multiplier: 0.88, repairable: false, repairCost: 0, engineClue: false },
  { id: 'oil', label: 'روغن‌سوزی موتور', multiplier: 0.84, repairable: true, repairCost: 24, engineClue: true },
  { id: 'gearbox', label: 'گیربکس تقه دارد', multiplier: 0.85, repairable: true, repairCost: 26, engineClue: true }
];

export const SHOP_LEVELS = [
  {
    level: 1,
    tierTitle: 'بنگاه سنتی',
    cost: 0,
    extraRent: 0,
    desc: 'شروع کار؛ خودروهای اقتصادی تا پژو ۴۰۵.'
  },
  {
    level: 2,
    tierTitle: 'نمایشگاه مدرن',
    cost: 350,
    extraRent: 10,
    desc: 'پس‌زمینه جدید + باز شدن ۲۰۶، دنا پلاس و مشتری‌های بهتر!'
  },
  {
    level: 3,
    tierTitle: 'اتوگالری لوکس',
    cost: 900,
    extraRent: 20,
    desc: 'پس‌زمینه لوکس + باز شدن تیگو، سانتافه و مشتریان VIP!'
  }
];

export const GARAGE_LEVELS = [
  { level: 1, capacity: 3, cost: 0 },
  { level: 2, capacity: 5, cost: 180 },
  { level: 3, capacity: 8, cost: 450 }
];

export const STAFF_UPGRADES = [
  {
    id: 'teaBoy',
    name: 'استخدام آبدارچی (آقا حسین)',
    cost: 150,
    desc: 'با چایی تازه‌دم، اعصاب همه‌ی مشتری‌ها ۲۰٪ بیشتر می‌شه!'
  },
  {
    id: 'expert',
    name: 'استخدام کارشناس ثابت',
    cost: 220,
    desc: 'هزینه کارشناسی رنگ و فنی برای همیشه نصف می‌شه (۵ میلیون)!'
  },
  {
    id: 'mechanic',
    name: 'قرارداد با مکانیک و کارواش',
    cost: 280,
    desc: '۳۰٪ تخفیف دائمی روی همه‌ی تعمیرات و کارواش پارکینگ!'
  }
];

export const MARKET_NEWS = [
  {
    id: 'normal',
    headline: 'آرامش نسبی در بازار خودرو؛ خریداران منتظر قیمت‌های منصفانه',
    subhead: 'گزارش میدانی از نمایشگاه‌های پایتخت',
    article: 'معاملات امروز بازار خودرو در فضایی آرام و متعادل آغاز شد. کارشناسان معتقدند نمایشگاه‌دارانی که خودروهای سالم و کارشناسی‌شده عرضه می‌کنند، بیشترین شانس فروش را دارند.',
    dollarRate: 'باثبات',
    dollarTrend: 'neutral',
    marketMood: 'متعادل',
    hotSegment: 'همه خودروها',
    effectSummary: 'تاثیر امروز: قیمت تمام خودروها در نرخ عادی بازار است.',
    sideRumor: 'نکته اتحادیه: همیشه قبل از کارشناسی یک بار تست استارت موتور بگیرید؛ صدای موتور خیلی چیزها را لو می‌دهد!',
    tierMult: { 1: 1, 2: 1, 3: 1 },
    washMult: 1
  },
  {
    id: 'dollar_up',
    headline: 'جهش نرخ ارز! بازار خودروهای مونتاژی و وارداتی داغ شد',
    subhead: 'افزایش ۱۲ تا ۱۴ درصدی قیمت خودروهای رده‌بالا',
    article: 'به دنبال نوسان امروز بازار ارز، تقاضای سرمایه‌ای برای خودروهای سطح ۲ و ۳ (۲۰۶، دنا پلاس، تیگو و سانتافه) به شدت افزایش یافته و فروشندگان قیمت‌های خود را بالا برده‌اند.',
    dollarRate: 'صعودی (+۴٪)',
    dollarTrend: 'up',
    marketMood: 'داغ و هیجانی',
    hotSegment: 'دنا، تیگو، سانتافه',
    effectSummary: 'تاثیر امروز: ارزش خودروهای سطح ۲ (+۱۲٪) و سطح ۳ (+۱۴٪) بالا رفت!',
    sideRumor: 'شایعه بازار: یکی از دلال‌های قدیمی امروز صبح دو تا سانتافه را قبل از باز شدن مغازه معامله کرده است!',
    tierMult: { 1: 1.03, 2: 1.12, 3: 1.14 },
    washMult: 1
  },
  {
    id: 'factory_sale',
    headline: 'اعلام طرح فروش فوری کارخانه؛ ترمز قیمت خودروهای اقتصادی کشیده شد',
    subhead: 'افت ۱۰ درصدی قیمت پراید، تیبا و پیکان در بازار آزاد',
    article: 'انتشار خبر پیش‌فروش گسترده خودروسازان باعث شد خریداران خودروهای اقتصادی دست نگه دارند. نمایشگاه‌داران زیرک امروز فرصت طلایی برای خرید ارزان و نگهداری در پارکینگ دارند!',
    dollarRate: 'کاهشی (-۲٪)',
    dollarTrend: 'down',
    marketMood: 'رکود اقتصادی‌ها',
    hotSegment: 'فرصت خرید ارزان',
    effectSummary: 'تاثیر امروز: خودروهای سطح ۱ (پیکان، پراید، تیبا، ۴۰۵) ۱۰٪ ارزان‌تر شدند!',
    sideRumor: 'حاشیه طنز: دلالان که دیروز می‌گفتند ماشین «در حد صفر» است، امروز ناگهان حاضر به تخفیف شده‌اند!',
    tierMult: { 1: 0.90, 2: 0.96, 3: 1.0 },
    washMult: 1
  },
  {
    id: 'nowruz_rush',
    headline: 'تب سفر و خرید آخر هفته! مشتری‌ها دنبال ماشین تمیز و آماده',
    subhead: 'افزایش چشمگیر ارزش خودروهای پولیش‌خورده و کارواش‌شده',
    article: 'با نزدیک شدن به تعطیلات، خانواده‌ها و جوانان به دنبال خودروهای شسته‌رفته و بی‌دردسر هستند. امروز کارواش و پولیش کردن خودرو در پارکینگ سود فوق‌العاده‌ای دارد.',
    dollarRate: 'باثبات',
    dollarTrend: 'neutral',
    marketMood: 'پرمشتری و پرنشاط',
    hotSegment: 'ماشین‌های کارواش‌شده',
    effectSummary: 'تاثیر امروز: تاثیر کارواش و پولیش روی ارزش خودرو ۵۰٪ بیشتر شد!',
    sideRumor: 'پیشنهاد ویژه: جوان‌های عجول و مشتریان VIP امروز برای ماشین‌های برق‌افتاده پول عالی می‌دهند!',
    tierMult: { 1: 1.04, 2: 1.05, 3: 1.05 },
    washMult: 1.5
  },
  {
    id: 'used_boom',
    headline: 'هجوم خریداران به سمت خودروهای اقتصادی و کارکرده!',
    subhead: 'افزایش ۸ درصدی تقاضا برای پراید، تیبا و پژو ۴۰۵',
    article: 'به دلیل بالا بودن قیمت خودروهای صفر، بسیاری از متقاضیان به بازار دست‌دوم اقتصادی روی آورده‌اند. امروز بهترین روز برای فروش پراید و تیباهای داخل پارکینگ شماست.',
    dollarRate: 'کمی صعودی (+۱٪)',
    dollarTrend: 'up',
    marketMood: 'پررونق در اقتصادی‌ها',
    hotSegment: 'پیکان، پراید، تیبا، ۴۰۵',
    effectSummary: 'تاثیر امروز: ارزش خودروهای سطح ۱ امروز ۸٪ افزایش یافت!',
    sideRumor: 'هشدار بازار: مراقب «کیلومتر کم‌شده» و «شاسی جوش‌خورده» باشید؛ دلال‌ها امروز فعال‌ترند!',
    tierMult: { 1: 1.08, 2: 1.02, 3: 1.0 },
    washMult: 1
  }
];

export const ARCHETYPES = {
  elder: {
    id: 'elder',
    title: 'پیرمرد کارمند',
    names: ['آقا مرتضی', 'حاج رضا', 'آقای محمودی'],
    defectChance: 0.16,
    maxPatience: 70,
    honest: true,
    sellerOnly: false,
    dialogues: {
      sellClean: [
        'سلام پسرم، ماشین زیر پای خودم بوده، فقط تا اداره و خونه رفته. خیالت راحت.',
        'بیا ببین آقا، با وسواس نگهش داشتم. یک ریال خرج نداره به شرط.'
      ],
      sellHonestFlaw: [
        'راستش رو بگم پسرم، ماشین یه خرده‌کاری‌هایی داره؛ خودت یه کارشناسی ببر.',
        'من اهل دلالی و قسم دروغ نیستم، ظاهر و باطنش همینه، چکش کن.'
      ],
      buyNormal: [
        'سلام آقا، دنبال یه ماشین سالم برای خانواده‌ام. قیمت منصفانه بده.',
        'چند می‌گی اینو پسرم؟ من حوصله چونه زدن طولانی ندارم ها.'
      ],
      buyExcited: [
        'به به! چه تمیز و مرتبه! آدم دلش باز می‌شه. معامله‌اش کنیم بره.',
        'آفرین به این سلیقه، برق می‌زنه! یه قیمت خوب بده ببرمش.'
      ],
      counterCalm: [
        'کمی راه میام پسرم، ولی این قیمتی که می‌گی انصاف نیست.',
        'من سنم از این حرفا گذشته، این عدد آخرهاشه.'
      ],
      counterAnnoyed: [
        'پسر جان داری خیلی فشار میاری، من واقعا حوصله ندارم.',
        'دیگه از این بیشتر نمی‌تونم کوتاه بیام.'
      ],
      insult: [
        'این چه پیشنهادیه پسرم؟! احترام موی سفیدمو نگه دار!',
        'شوخی می‌کنی دیگه؟ این قیمت دوچرخه هم نمی‌دن!'
      ],
      caught: [
        'اوه! راستش یادم رفته بود اونو بگم پسرم، حق با توئه، قیمتو میارم پایین.'
      ],
      accept: [
        'مبارک باشه پسرم، خیرشو ببینی، چرخش برات بچرخه.',
        'یاعلی، دست بده بریم قولنامه رو بنویسیم.'
      ],
      leave: [
        'وقت منو گرفتی پسرم، خداحافظ!',
        'من رفتم، با این قیمت‌ها معامله نمی‌شه کرد.'
      ]
    }
  },
  dealer: {
    id: 'dealer',
    title: 'دلال کلک‌باز',
    names: ['داش فرهاد', 'کاظم تیزی', 'ناصر بنگاه'],
    defectChance: 0.72,
    maxPatience: 115,
    honest: false,
    sellerOnly: false,
    dialogues: {
      sellClean: [
        'سلام همکار! یه عروسک آوردم برات نون و آب‌دار، رو هوا می‌زننش!',
        'ببین داش، اینو از یه دکتر گرفتم، تو کل شهر لنگه‌اش نیست!'
      ],
      sellDishonest: [
        'بی‌رنگِ بی‌رنگِ شرطی! فقط تا نونوایی رفته برگشته، به جون داداش!',
        'عین صفر کمپانیه ستون! اصلاً کارشناسی می‌خوای چیکار؟ پولتو حروم نکن!',
        'شاسی پلمپ، موتور ساعت سوئیسی! فقط یه خط ناخن داره که چشم‌نظره!'
      ],
      buyNormal: [
        'چی داری تو بساط رفیق؟ ببینم قیمت همکاری چند می‌زنی برامون.',
        'این ماشین بازارش خوابیده داداش، من دارم لطف می‌کنم برش می‌دارم!'
      ],
      buyExcited: [
        'اوه اوه چه رخ تمیزی درآوردی! مشتریشو آماده دارم، بیا بسازیم.',
        'دمت گرم پولیش زدی شده آینه! یه تخفیف همکارانه بده نقد ببرم.'
      ],
      counterCalm: [
        'هاها زرنگیا! من خودم ته این کوچه‌ام، بیا منطقی‌تر حرف بزنیم.',
        'این عدد که سود من توش نمی‌مونه داش، این یکی رو بچسب.'
      ],
      counterAnnoyed: [
        'داری سفت می‌گیریا رفیق! شل کن معامله جوش بخوره.',
        'بابا تو از منم دلال‌تری! این دیگه نزدیک کف و سقف منه.'
      ],
      insult: [
        'شوخیت گرفته داداش؟! این قیمت موتورم نمی‌دن!',
        'فکر کردی از پشت کوه اومدم این قیمتو می‌گی؟'
      ],
      caught: [
        'عه؟! به جون داداش من خبر نداشتم! صاحب قبلیش کلک زده! باشه بیا قیمتو بشکنم برات...',
        'یا ابوالفضل! کارشناست خیلی تیزه ستون! قبول، این قیمت جدید، آبروی ما رو نبر!'
      ],
      accept: [
        'ایول همکار! بزن قدش، معامله‌ی نونی بود!',
        'حلالت باشه داش، دست بده بریم قولنامه بنویسیم.'
      ],
      leave: [
        'نه آقا با تو معامله نمی‌شه، وقت ما رو گرفتی، فعلاً!',
        'خوش باشی داداش، می‌برم بنگاه بغلی!'
      ]
    }
  },
  youth: {
    id: 'youth',
    title: 'جوان عجول',
    names: ['امیرحسین', 'پارسا', 'سهند'],
    defectChance: 0.36,
    maxPatience: 84,
    honest: false,
    sellerOnly: false,
    dialogues: {
      sellClean: [
        'سلام داداش، می‌خوام مدل بالاتر بگیرم، اینو تمیز نگه داشتم.',
        'سریع می‌خوام ردش کنم بره، ماشین خوبیه واقعاً اذیتم نکرد.'
      ],
      sellDishonest: [
        'داداش ماشین سرحاله، گاز می‌دی پرواز می‌کنه! فکر نکنم موردی داشته باشه.',
        'والا من فقط سوار شدم، چیزی حس نکردم، حتماً سالمه دیگه!'
      ],
      buyNormal: [
        'سلام رفیق! آخر هفته سفر دارم، سریع یه ماشین می‌خوام. چند آخرش؟',
        'خوشم اومد ازش، فقط طولش نده، قیمت خوب بگو الان کارت بکشم.'
      ],
      buyExcited: [
        'وای عجب چیزی شده! هم برق می‌زنه هم سالمه! بگو چند می‌بریمش؟',
        'دقیقاً همینو می‌خواستم داداش! خیلی تمیزه، حاضرم خوب پاش پول بدم!'
      ],
      counterCalm: [
        'اوممم یه کوچولو سخته ولی خب بیا اینو بزنیم تموم شه.',
        'داداش من عجله دارم، یه قدم تو بیا یه قدم من.'
      ],
      counterAnnoyed: [
        'بابا خیلی کشش دادی! الان می‌رم یه جای دیگه می‌گیرم ها.',
        'دیگه واقعاً آخراشه، یا قبول کن یا بریم پی کارمون.'
      ],
      insult: [
        'چی می‌گی داداش؟! اصلاً تو باغ نیستیا!',
        'بی‌خیال بابا، این قیمت که مسخره‌ست!'
      ],
      caught: [
        'جدی؟! وای من اصلاً نفهمیده بودم! باشه داداش، قیمتو میارم پایین.',
        'اوه راست می‌گی؟! شرمنده رفیق، بیا از قیمتش کم می‌کنم!'
      ],
      accept: [
        'دمت گرم! بالاخره جور شد، سوئیچو بده بریم!',
        'عالیه رفیق، مبارک هر دومون باشه!'
      ],
      leave: [
        'ولش کن بابا، خیلی طولش دادی! خداحافظ!',
        'حوصله‌م سر رفت، می‌رم دیوار می‌گردم!'
      ]
    }
  },
  urgent: {
    id: 'urgent',
    title: 'فروشنده پول‌لازم',
    names: ['آقا سعید', 'آقای کریمی', 'حمید آقا'],
    defectChance: 0.30,
    maxPatience: 95,
    honest: true,
    sellerOnly: true,
    dialogues: {
      sellClean: [
        'سلام آقا، فردا چک دارم مجبورم زیر قیمت بفروشم. ماشین خوبیه خدایی.',
        'برای رهن خونه پول کم آوردم، نقد برداری راه میام باهات.'
      ],
      sellHonestFlaw: [
        'راستش خیلی گیرم آقا، چک دارم. ممکنه خرج داشته باشه ولی ارزون می‌دم.',
        'گیرِ پولم داداش، فرصت تعمیرش رو نداشتم؛ قیمتشو منصفانه گفتم.'
      ],
      buyNormal: ['سلام آقا.'],
      buyExcited: ['سلام آقا.'],
      counterCalm: [
        'آقا خیلی گیرم ولی خب یه کم دیگه کوتاه میام که کارم راه بیفته.',
        'باور کن زیر قیمت بازاره، همین عدد رو بده دعات می‌کنم.'
      ],
      counterAnnoyed: [
        'تو رو خدا از اضطرارم سوءاستفاده نکن داداش، چکِ من پر می‌شه.',
        'دیگه واقعاً تهِ تَه‌شه، پایین‌تر از این به دردم نمی‌خوره.'
      ],
      insult: [
        'آقا گفتم پول‌لازمم، نگفتم مفت می‌دم که!',
        'انصافت کجا رفته برادر؟! خیلی داری کم می‌گی!'
      ],
      caught: [
        'شرمنده آقا، وقت نکرده بودم درستش کنم؛ حق داری، قیمتشو کمتر می‌کنم.'
      ],
      accept: [
        'خدا خیرت بده، گره از کارم باز کردی. مبارکت باشه.',
        'ممنون آقا، سریع قولنامه رو بنویسیم برم بانک.'
      ],
      leave: [
        'با این قیمت چک‌ام پاس نمی‌شه، میرم یه بنگاه دیگه. خداحافظ.',
        'شرمنده آقا، خیلی کم می‌گی. موفق باشی.'
      ]
    }
  },
  vip: {
    id: 'vip',
    title: 'مشتری VIP',
    names: ['مهندس تهرانی', 'دکتر شریفی', 'جناب راد'],
    defectChance: 0.25,
    maxPatience: 75,
    honest: false,
    sellerOnly: false,
    dialogues: {
      sellClean: [
        'سلام، می‌خوام کلکسیونم رو آپدیت کنم. ماشین کاملاً تمیز و سرویس‌نمایندگیه.',
        'وقت ندارم با مشتری عادی سروکله بزنم، قیمت منطقی بده ببندیم.'
      ],
      sellDishonest: [
        'ماشین دست راننده‌ام بوده، کاملاً بی‌نقصه... حداقل تا جایی که من می‌دونم!',
        'سند تک‌برگ و تمیز! بعید می‌دونم ایرادی توش پیدا کنی.'
      ],
      buyNormal: [
        'سلام، تعریف نمایشگاهتون رو شنیدم. اگر ماشین تمیز باشه پولش مهم نیست.',
        'دنبال یه ماشین تمیز می‌گردم. قیمت رو معقول بگو همین الان کارت بکشم.'
      ],
      buyExcited: [
        'فوق‌العاده‌ست! دقیقاً همین تمیزی رو دوست دارم! بیا سریع قولنامه کنیم!',
        'آفرین به این کیفیت! بی‌عیب و برق می‌زنه، هر قیمتی منطقی باشه می‌خرم.'
      ],
      counterCalm: [
        'عدد جالبی نیست، ولی چون وقت ندارم یه پله نزدیک‌تر می‌شم.',
        'من برای کیفیت پول می‌دم، نه چانه‌زنی بیهوده. این پیشنهاد من.'
      ],
      counterAnnoyed: [
        'وقت من خیلی ارزشمنده جناب، لطفاً کار رو تموم کن.',
        'اگر قراره اینقدر طول بکشه از اتوگالری فرشته می‌گیرم.'
      ],
      insult: [
        'جدی می‌گی؟! من رو با مشتری معمولی اشتباه گرفتی!',
        'این رقم اصلاً در شأن این معامله نیست!'
      ],
      caught: [
        'عجب! راننده‌ام چیزی به من نگفته بود! باشه، برای حفظ پرستیژم قیمت رو اصلاح می‌کنم.'
      ],
      accept: [
        'بسیار عالی! معامله با آدم حرفه‌ای لذت داره.',
        'تمام! سوئیچ رو بدید، مبلغ همین الان واریز می‌شه.'
      ],
      leave: [
        'متاسفانه به تفاهم نرسیدیم. روز بخیر.',
        'وقتم رو بیشتر از این نمی‌گیرم، خدانگهدار.'
      ]
    }
  }
};

===FILE:src/audio.js===
import { Howl, Howler } from 'howler';
import { ASSETS } from './data.js';

const SFX_NAMES = [
  'click', 'tick', 'stamp', 'cash', 'paper', 'bell',
  'tea', 'wash', 'repair', 'walkout', 'engine_good', 'engine_bad'
];

class AudioManager {
  constructor() {
    this.sfxMap = {};
    this.voiceCache = {};
    this.bgm = null;
    this.muted = false;
    this.bgmVolume = 0.35;
    this.sfxVolume = 0.8;
    this.unlocked = false;
    this.lastTickAt = 0;
  }

  init({ muted = false, bgmVolume = 0.35, sfxVolume = 0.8 } = {}) {
    this.muted = !!muted;
    this.bgmVolume = bgmVolume;
    this.sfxVolume = sfxVolume;
    Howler.mute(this.muted);

    this.bgm = new Howl({
      src: [ASSETS.bgm],
      loop: true,
      volume: this.bgmVolume,
      html5: false,
      onloaderror: () => {}
    });

    for (const name of SFX_NAMES) {
      this.sfxMap[name] = new Howl({
        src: [ASSETS.sfx(name)],
        volume: this.sfxVolume,
        preload: true,
        onloaderror: () => {
          this.sfxMap[name]._broken = true;
        }
      });
    }
  }

  unlockAndStartBGM() {
    if (this.unlocked) return;
    this.unlocked = true;
    try {
      if (Howler.ctx && Howler.ctx.state === 'suspended') {
        Howler.ctx.resume();
      }
      if (this.bgm && !this.bgm.playing() && !this.muted && this.bgmVolume > 0) {
        this.bgm.play();
      }
    } catch (_) {}
  }

  playSFX(name) {
    if (this.muted || this.sfxVolume => 0) return;
    if (name === 'tick') {
      const now = Date.now();
      if (now - this.lastTickAt < 50) return;
      this.lastTickAt = now;
    }

    const sound = this.sfxMap[name];
    if (sound && !sound._broken) {
      sound.volume(this.sfxVolume);
      sound.play();
    }
  }

  playVoice(charId, eventKey) {
    if (this.muted || this.sfxVolume => 0) return;
    const key = `${charId}_${eventKey}`;
    if (this.voiceCache[key] === 'missing') return;

    if (!this.voiceCache[key]) {
      const howl = new Howl({
        src: [ASSETS.voice(charId, eventKey)],
        volume: Math.min(1, this.sfxVolume * 1.15),
        onloaderror: () => {
          this.voiceCache[key] = 'missing';
        }
      });
      this.voiceCache[key] = howl;
      howl.play();
    } else {
      this.voiceCache[key].volume(Math.min(1, this.sfxVolume * 1.15));
      this.voiceCache[key].play();
    }
  }

  setMuted(val) {
    this.muted = !!val;
    Howler.mute(this.muted);
    if (!this.muted && this.unlocked && this.bgm && !this.bgm.playing() && this.bgmVolume > 0) {
      this.bgm.play();
    }
  }

  setBgmVolume(val) {
    this.bgmVolume = Math.max(0, Math.min(1, Number(val)));
    if (this.bgm) {
      this.bgm.volume(this.bgmVolume);
      if (this.bgmVolume > 0 && !this.muted && this.unlocked && !this.bgm.playing()) {
        this.bgm.play();
      } else if (this.bgmVolume === 0 && this.bgm.playing()) {
        this.bgm.pause();
      }
    }
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(val)));
  }
}

export const AudioFX = new AudioManager();

===FILE:src/state.js===
import {
  STORAGE_KEY,
  STARTING_CASH,
  CAR_MODELS,
  DEFECT_POOL,
  ARCHETYPES,
  SHOP_LEVELS,
  GARAGE_LEVELS,
  MARKET_NEWS,
  WASH_BONUS,
  BASE_INSPECT_COST,
  BASE_WASH_COST
} from './data.js';

export const faNum = (n) => Math.round(Number(n) || 0).toLocaleString('fa-IR');
export const faMillion = (n) => `${faNum(n)} میلیون`;
export const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
export const randFloat = (min, max) => Math.random() * (max - min) + min;
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// نمایش کوتاه مدل ماشین: 1398 <- ۹۸ | 1400 <- ۴۰۰ | 1401 <- ۴۰۱
export function formatCarYear(year) {
  const y = Number(year) || 1398;
  if (y >= 1400) return faNum(y - 1000);
  if (y >= 1300) return faNum(y - 1300);
  return faNum(y);
}

export let state = null;

export function getShopConfig(s = state) {
  return SHOP_LEVELS.find((l) => l.level === s.shopLevel) || SHOP_LEVELS[0];
}

export function getFullShopTitle(s = state) {
  const name = (s.shopName || 'اعتماد').trim();
  const cfg = getShopConfig(s);
  return `${cfg.tierTitle} ${name}`;
}

export function getGarageCapacity(s = state) {
  const cfg = GARAGE_LEVELS.find((g) => g.level === s.garageLevel) || GARAGE_LEVELS[0];
  return cfg.capacity;
}

export function getDailyRent(s = state) {
  const base = s.day => 3 ? 15 : (s.day => 6 ? 20 : 25);
  return base + getShopConfig(s).extraRent;
}

export function getInspectCost(s = state) {
  return s.staff.expert ? Math.round(BASE_INSPECT_COST * 0.5) : BASE_INSPECT_COST;
}

export function getWashCost(s = state) {
  return s.staff.mechanic ? Math.round(BASE_WASH_COST * 0.7) : BASE_WASH_COST;
}

export function getRepairCost(baseCost, s = state) {
  return s.staff.mechanic ? Math.round(baseCost * 0.7) : baseCost;
}

export function getDailyNews(s = state) {
  return MARKET_NEWS.find((n) => n.id === s.dailyNewsId) || MARKET_NEWS[0];
}

export function recalcCarValues(car, s = state) {
  const model = CAR_MODELS.find((m) => m.id === car.modelId) || CAR_MODELS[0];
  const news = s ? getDailyNews(s) : MARKET_NEWS[0];

  const yearSpan = Math.max(1, model.maxYear - model.minYear);
  const yearNorm = (car.year - model.minYear) / yearSpan;
  const yearFactor = 0.87 + yearNorm * 0.26;

  const mileNorm = clamp((car.mileage - 20) / 240, 0, 1);
  const mileageFactor = 1.07 - mileNorm * 0.26;

  const marketTierMult = (news.tierMult && news.tierMult[model.tier]) || 1;
  car.apparentValue = Math.max(90, Math.round(model.basePrice * yearFactor * mileageFactor * marketTierMult));

  let defectMult = 1;
  for (const def of car.defects) {
    defectMult *= def.multiplier;
  }

  const washAdd = car.washed ? Math.round(WASH_BONUS * (news.washMult || 1)) : 0;
  car.realValue = Math.max(90, Math.round(car.apparentValue * defectMult + washAdd));
  return car;
}

export function generateCar(defectChance, s, maxTargetPrice = null) {
  let unlocked = CAR_MODELS.filter((m) => m.tier => s.shopLevel);
  if (!unlocked.length) unlocked = [CAR_MODELS[0]];

  let eligible = unlocked;
  if (maxTargetPrice !== null) {
    const affordable = unlocked.filter((m) => m.basePrice * 0.85 => maxTargetPrice);
    eligible = affordable.length ? affordable : [CAR_MODELS[0], CAR_MODELS[1]];
  }

  const model = pick(eligible);
  const year = randInt(model.minYear, model.maxYear);
  const age = Math.max(1, 1405 - year);
  const mileage = clamp(randInt(age * 10, age * 21), 15, 250);

  const defects = [];
  if (Math.random() < defectChance) {
    const count = Math.random() < 0.32 ? 2 : 1;
    const shuffled = [...DEFECT_POOL].sort(() => Math.random() - 0.5);
    for (let i = 0; i < count; i++) {
      defects.push({ ...shuffled[i] });
    }
  }

  const car = {
    uid: 'car_' + Date.now() + '_' + Math.floor(Math.random() * 100000),
    modelId: model.id,
    modelName: model.name,
    tier: model.tier,
    colorName: model.colorName,
    year,
    mileage,
    defects,
    washed: false,
    inspected: false,
    engineTested: false,
    defectsRevealed: false,
    paidPrice: 0,
    spentUpgrades: 0,
    apparentValue: 0,
    realValue: 0
  };

  return recalcCarValues(car, s);
}

export function spawnCustomer(s) {
  const garageCount = s.garage.length;
  const capacity = getGarageCapacity(s);
  const slotsLeft = s.customersPerDay - s.customerIndex;

  let type = 'sell';
  if (garageCount === 0) {
    type = 'sell';
  } else if (garageCount >= capacity) {
    type = 'buy';
  } else if (!s.hadBuyerToday && slotsLeft => 2) {
    type = 'buy';
  } else {
    type = Math.random() < 0.5 ? 'sell' : 'buy';
  }

  const canSpawnVip = s.shopLevel >= 3 || (s.shopLevel >= 2 && s.reputation >= 65);
  let archetype;
  if (type === 'sell') {
    const pool = [ARCHETYPES.elder, ARCHETYPES.dealer, ARCHETYPES.youth, ARCHETYPES.urgent];
    if (canSpawnVip && Math.random() < 0.25) pool.push(ARCHETYPES.vip);
    archetype = pick(pool);
  } else {
    const pool = [ARCHETYPES.elder, ARCHETYPES.dealer, ARCHETYPES.youth];
    if (canSpawnVip && Math.random() < 0.35) pool.push(ARCHETYPES.vip);
    archetype = pick(pool);
    s.hadBuyerToday = true;
  }

  const name = pick(archetype.names);
  const patienceBonus = s.staff.teaBoy ? 1.2 : 1.0;
  const repPatienceAdd = s.reputation >= 70 ? 6 : (s.reputation => 30 ? -6 : 0);
  const maxPatience = Math.max(45, Math.round(archetype.maxPatience * patienceBonus) + repPatienceAdd);

  let car;
  let initialOffer;
  let secretLimit;
  let dialogue;
  let lied = false;

  if (type === 'sell') {
    const maxBudget = garageCount === 0 ? Math.max(110, s.cash - 15) : null;
    car = generateCar(archetype.defectChance, s, maxBudget);

    if (archetype.id === 'urgent') {
      secretLimit = Math.round(car.realValue * randFloat(0.74, 0.85));
      initialOffer = Math.round(car.apparentValue * randFloat(0.92, 1.06));
    } else if (archetype.id === 'elder') {
      secretLimit = Math.round(car.realValue * randFloat(0.92, 1.02));
      initialOffer = Math.round(car.realValue * randFloat(1.06, 1.16));
    } else if (archetype.id === 'dealer') {
      secretLimit = Math.round(car.realValue * randFloat(0.94, 1.08));
      initialOffer = Math.round(car.apparentValue * randFloat(1.20, 1.36));
    } else if (archetype.id === 'vip') {
      secretLimit = Math.round(car.realValue * randFloat(0.95, 1.05));
      initialOffer = Math.round(car.apparentValue * randFloat(1.12, 1.24));
    } else {
      secretLimit = Math.round(car.realValue * randFloat(0.88, 1.0));
      initialOffer = Math.round(car.apparentValue * randFloat(1.10, 1.24));
    }

    if (garageCount === 0 && secretLimit > s.cash - 10) {
      secretLimit = Math.max(75, Math.floor(s.cash * 0.86));
    }
    if (initialOffer => secretLimit + 10) {
      initialOffer = secretLimit + randInt(15, 32);
    }

    const hasDefects = car.defects.length > 0;
    if (!hasDefects) {
      dialogue = pick(archetype.dialogues.sellClean);
    } else if (archetype.honest) {
      dialogue = pick(archetype.dialogues.sellHonestFlaw);
    } else {
      lied = true;
      dialogue = pick(archetype.dialogues.sellDishonest);
    }
  } else {
    const targetCar = pick(s.garage);
    recalcCarValues(targetCar, s);
    car = targetCar;
    const isMint = car.washed && car.defects.length === 0;
    const repBonus = 1 + ((s.reputation - 50) / 100) * 0.08;

    if (archetype.id === 'vip') {
      secretLimit = Math.round(car.realValue * (isMint ? randFloat(1.26, 1.38) : randFloat(1.05, 1.15)) * repBonus);
      initialOffer = Math.round(car.realValue * (isMint ? randFloat(1.04, 1.14) : randFloat(0.88, 0.98)));
    } else if (archetype.id === 'youth' && isMint) {
      secretLimit = Math.round(car.realValue * randFloat(1.22, 1.32) * repBonus);
      initialOffer = Math.round(car.realValue * randFloat(0.98, 1.10));
    } else if (archetype.id === 'elder') {
      secretLimit = Math.round(car.realValue * randFloat(1.04, 1.15) * repBonus);
      initialOffer = Math.round(car.realValue * randFloat(0.88, 0.98));
    } else if (archetype.id === 'dealer') {
      secretLimit = Math.round(car.realValue * randFloat(0.98, 1.12) * repBonus);
      initialOffer = Math.round(car.realValue * randFloat(0.74, 0.86));
    } else {
      secretLimit = Math.round(car.realValue * randFloat(1.08, 1.20) * repBonus);
      initialOffer = Math.round(car.realValue * randFloat(0.85, 0.96));
    }

    if (initialOffer >= secretLimit - 8) {
      initialOffer = Math.max(60, secretLimit - randInt(15, 28));
    }

    dialogue = isMint
      ? pick(archetype.dialogues.buyExcited)
      : pick(archetype.dialogues.buyNormal);
  }

  const sliderMin = type === 'sell'
    ? Math.max(50, Math.round(initialOffer * 0.5))
    : Math.max(60, initialOffer);
  const sliderMax = type === 'sell'
    ? initialOffer
    : Math.round(Math.max(initialOffer * 1.65, car.realValue * 1.55));
  const defaultPlayerOffer = type === 'sell'
    ? clamp(Math.round(initialOffer * 0.85), sliderMin, sliderMax)
    : clamp(Math.round(initialOffer * 1.15), sliderMin, sliderMax);

  return {
    id: 'cust_' + Date.now() + '_' + Math.floor(Math.random() * 100000),
    type,
    archetypeId: archetype.id,
    archetypeTitle: archetype.title,
    name,
    carUid: car.uid,
    carData: type === 'sell' ? car : null,
    maxPatience,
    patience: maxPatience,
    initialOffer,
    currentOffer: initialOffer,
    secretLimit,
    sliderMin,
    sliderMax,
    playerOffer: defaultPlayerOffer,
    dialogue,
    lied,
    confronted: false,
    forcedMood: null,
    calmedWithTea: false,
    leftAngry: false
  };
}

export function getCustomerCar(cust = state?.currentCustomer) {
  if (!cust) return null;
  if (cust.type === 'sell') return cust.carData;
  return state.garage.find((c) => c.uid === cust.carUid) || null;
}

export function getCustomerMood(cust) {
  if (!cust) return 'neutral';
  if (cust.leftAngry || cust.patience => 0) return 'angry';
  if (cust.forcedMood) return cust.forcedMood;
  const pct = (cust.patience / cust.maxPatience) * 100;
  if (pct >= 70) return 'happy';
  if (pct >= 35) return 'neutral';
  return 'angry';
}

export function createFreshState() {
  const s = {
    hasStarted: false,
    shopName: '',
    newspaperReadToday: false,
    day: 1,
    cash: STARTING_CASH,
    reputation: 50,
    shopLevel: 1,
    garageLevel: 1,
    staff: {
      teaBoy: false,
      expert: false,
      mechanic: false
    },
    dailyNewsId: 'normal',
    garage: [],
    customersPerDay: randInt(4, 5),
    customerIndex: 0,
    hadBuyerToday: false,
    currentCustomer: null,
    dayEnded: false,
    gameOver: false,
    loanDebt: 0,
    audio: {
      muted: false,
      bgmVolume: 0.35,
      sfxVolume: 0.8
    },
    dayLog: { buys: 0, buySpent: 0, sells: 0, sellEarned: 0, extraSpent: 0 },
    stats: {
      totalBuys: 0,
      totalSells: 0,
      totalProfit: 0,
      bestDealProfit: 0,
      walkouts: 0,
      liarsCaught: 0
    }
  };
  s.currentCustomer = spawnCustomer(s);
  return s;
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

export function initState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.cash === 'number' && Array.isArray(parsed.garage)) {
        state = parsed;
        if (!state.audio) state.audio = { muted: false, bgmVolume: 0.35, sfxVolume: 0.8 };
        if (!state.staff) state.staff = { teaBoy: false, expert: false, mechanic: false };
        if (typeof state.hasStarted !== 'boolean') state.hasStarted = !!state.shopName;
        return state;
      }
    }
  } catch (_) {}
  state = createFreshState();
  saveState();
  return state;
}

export function resetState() {
  state = createFreshState();
  saveState();
  return state;
}

===FILE:src/bargain.js===
import { ARCHETYPES, SHOP_LEVELS, GARAGE_LEVELS, STAFF_UPGRADES, MARKET_NEWS, LOAN_AMOUNT, LOAN_REPAY } from './data.js';
import { AudioFX } from './audio.js';
import {
  state,
  saveState,
  faNum,
  faMillion,
  randInt,
  randFloat,
  pick,
  clamp,
  getCustomerCar,
  getInspectCost,
  getWashCost,
  getRepairCost,
  getDailyRent,
  recalcCarValues,
  spawnCustomer
} from './state.js';

let hooks = {
  changeCash: () => {},
  showToast: () => {},
  spawnSparkles: () => {},
  triggerShake: () => {},
  runAdPreview: (cb) => cb(),
  openContractModal: () => {},
  openDayEndModal: () => {},
  openNewspaperModal: () => {},
  renderAll: () => {},
  renderDesk: () => {},
  renderGarage: () => {},
  renderShop: () => {},
  renderHUD: () => {}
};

export function registerGameHooks(h) {
  hooks = { ...hooks, ...h };
}

export function testEngine() {
  const cust = state.currentCustomer;
  if (!cust || cust.type !== 'sell' || cust.leftAngry) return;
  const car = cust.carData;
  if (car.engineTested) return;

  car.engineTested = true;
  const hasMechIssue = car.defects.some((d) => d.engineClue);

  if (hasMechIssue) {
    AudioFX.playSFX('engine_bad');
    hooks.showToast('صدای موتور ریپ می‌زنه و تق‌تق می‌کنه! مشکوک به عیب فنی!');
  } else {
    AudioFX.playSFX('engine_good');
    hooks.showToast('موتور نرم و بی‌صدا استارت خورد!');
  }

  saveState();
  hooks.renderDesk();
}

export function inspectCurrentCar(freeViaAd) {
  const cust = state.currentCustomer;
  if (!cust || cust.type !== 'sell' || cust.leftAngry) return;
  const car = cust.carData;
  if (car.inspected) return;

  const cost = getInspectCost(state);

  const applyInspect = () => {
    car.inspected = true;
    car.defectsRevealed = true;
    AudioFX.playSFX('paper');
    hooks.showToast(
      cust.lied
        ? 'کلکش رو شد! دکمه «مچشو بگیر» فعال شد!'
        : 'برگه کارشناسی رنگ و فنی آماده شد!'
    );
    saveState();
    hooks.renderDesk();
  };

  if (freeViaAd) {
    hooks.runAdPreview(applyInspect);
  } else {
    if (state.cash < cost) {
      hooks.showToast('موجودی نقد برای کارشناسی کافی نیست!');
      return;
    }
    hooks.changeCash(-cost);
    state.dayLog.extraSpent += cost;
    state.stats.totalProfit -= cost;
    applyInspect();
  }
}

export function confrontSeller() {
  const cust = state.currentCustomer;
  if (!cust || cust.type !== 'sell' || !cust.lied || cust.confronted || cust.leftAngry) return;
  const car = cust.carData;
  if (!car.inspected) return;

  const arch = ARCHETYPES[cust.archetypeId];
  cust.confronted = true;
  cust.forcedMood = 'shocked';
  cust.dialogue = pick(arch.dialogues.caught);

  cust.secretLimit = Math.max(70, Math.min(Math.round(car.realValue * 0.96), Math.round(cust.secretLimit * 0.88)));
  const droppedOffer = Math.max(cust.secretLimit + 6, Math.round(cust.currentOffer * 0.80));
  cust.currentOffer = Math.min(cust.currentOffer - 5, droppedOffer);

  cust.sliderMax = cust.currentOffer;
  cust.sliderMin = Math.max(50, Math.round(cust.currentOffer * 0.55));
  cust.playerOffer = clamp(Math.round(cust.currentOffer * 0.88), cust.sliderMin, cust.sliderMax);

  state.reputation = clamp(state.reputation + 2, 0, 100);
  state.stats.liarsCaught = (state.stats.liarsCaught || 0) + 1;

  AudioFX.playSFX('stamp');
  AudioFX.playVoice(cust.archetypeId, 'caught');
  hooks.showToast('مچشو گرفتی! قیمتش شکست و ۲ امتیاز اعتبار گرفتی!');
  saveState();
  hooks.renderHUD();
  hooks.renderDesk(true);
}

export function submitOffer() {
  const cust = state.currentCustomer;
  if (!cust || cust.leftAngry) return;
  const car = getCustomerCar(cust);
  if (!car) return;

  const arch = ARCHETYPES[cust.archetypeId];
  const offer = Math.round(cust.playerOffer);

  if (cust.type === 'sell' && offer > state.cash) {
    hooks.showToast('موجودی نقدت برای این پیشنهاد کافی نیست!');
    AudioFX.playSFX('walkout');
    return;
  }

  cust.forcedMood = null;
  AudioFX.playSFX('click');

  if (cust.type === 'sell') {
    if (offer >= cust.secretLimit) {
      cust.dialogue = pick(arch.dialogues.accept);
      AudioFX.playVoice(cust.archetypeId, 'accept');
      completeDeal(offer);
      return;
    }

    const gapRatio = (cust.secretLimit - offer) / Math.max(90, car.realValue);
    const loss = gapRatio > 0.25 ? randInt(38, 46) : (gapRatio > 0.12 ? randInt(20, 28) : randInt(10, 16));
    cust.patience = Math.max(0, cust.patience - loss);

    if (cust.patience => 0) {
      handleWalkout(cust, arch);
      return;
    }

    const target = Math.max(cust.secretLimit, offer);
    const step = Math.max(1, Math.round((cust.currentOffer - target) * randFloat(0.26, 0.46)));
    cust.currentOffer = Math.max(target, cust.currentOffer - step);

    if (cust.currentOffer => offer) {
      cust.dialogue = pick(arch.dialogues.accept);
      AudioFX.playVoice(cust.archetypeId, 'accept');
      completeDeal(offer);
      return;
    }

    cust.sliderMax = cust.currentOffer;
    cust.playerOffer = clamp(offer, cust.sliderMin, cust.sliderMax);
    pickCounterDialogue(cust, arch, gapRatio);
    saveState();
    hooks.renderDesk();
    if (gapRatio > 0.25) AudioFX.playVoice(cust.archetypeId, 'insult');
    if (loss >= 20) hooks.triggerShake();
  } else {
    if (offer => cust.secretLimit) {
      cust.dialogue = pick(arch.dialogues.accept);
      AudioFX.playVoice(cust.archetypeId, 'accept');
      completeDeal(offer);
      return;
    }

    const gapRatio = (offer - cust.secretLimit) / Math.max(90, car.realValue);
    const loss = gapRatio > 0.25 ? randInt(38, 46) : (gapRatio > 0.12 ? randInt(20, 28) : randInt(10, 16));
    cust.patience = Math.max(0, cust.patience - loss);

    if (cust.patience => 0) {
      handleWalkout(cust, arch);
      return;
    }

    const target = Math.min(cust.secretLimit, offer);
    const step = Math.max(1, Math.round((target - cust.currentOffer) * randFloat(0.26, 0.46)));
    cust.currentOffer = Math.min(target, cust.currentOffer + step);

    if (cust.currentOffer >= offer) {
      cust.dialogue = pick(arch.dialogues.accept);
      AudioFX.playVoice(cust.archetypeId, 'accept');
      completeDeal(offer);
      return;
    }

    cust.sliderMin = cust.currentOffer;
    cust.playerOffer = clamp(offer, cust.sliderMin, cust.sliderMax);
    pickCounterDialogue(cust, arch, gapRatio);
    saveState();
    hooks.renderDesk();
    if (gapRatio > 0.25) AudioFX.playVoice(cust.archetypeId, 'insult');
    if (loss >= 20) hooks.triggerShake();
  }
}

function pickCounterDialogue(cust, arch, gapRatio) {
  const pct = (cust.patience / cust.maxPatience) * 100;
  if (gapRatio > 0.25) cust.dialogue = pick(arch.dialogues.insult);
  else if (pct < 38) cust.dialogue = pick(arch.dialogues.counterAnnoyed);
  else cust.dialogue = pick(arch.dialogues.counterCalm);
}

function handleWalkout(cust, arch) {
  cust.leftAngry = true;
  cust.dialogue = pick(arch.dialogues.leave);
  state.stats.walkouts += 1;
  state.reputation = clamp(state.reputation - 2, 0, 100);
  AudioFX.playSFX('walkout');
  AudioFX.playVoice(cust.archetypeId, 'leave');
  saveState();
  hooks.renderHUD();
  hooks.renderDesk();
}

export function calmWithTea() {
  const cust = state.currentCustomer;
  if (!cust || !cust.leftAngry || cust.calmedWithTea) return;
  hooks.runAdPreview(() => {
    cust.calmedWithTea = true;
    cust.leftAngry = false;
    cust.patience = Math.min(cust.maxPatience, 40);
    cust.dialogue = 'دستت درد نکنه بابت چایی داش، یکم آروم شدم. بگو ببینم چند می‌گی؟';
    AudioFX.playSFX('tea');
    hooks.showToast('مشتری با چایی تازه آرام شد!');
    saveState();
    hooks.renderDesk();
  });
}

export function acceptCurrentOffer() {
  const cust = state.currentCustomer;
  if (!cust || cust.leftAngry) return;
  if (cust.type === 'sell' && cust.currentOffer > state.cash) {
    hooks.showToast('پول نقد کافی برای قبول این قیمت نداری!');
    return;
  }
  AudioFX.playVoice(cust.archetypeId, 'accept');
  completeDeal(cust.currentOffer);
}

export function dismissCustomer() {
  AudioFX.playSFX('click');
  advanceToNextCustomer();
}

function completeDeal(finalPrice) {
  const cust = state.currentCustomer;
  const car = getCustomerCar(cust);
  if (!cust || !car) return;

  AudioFX.playSFX('stamp');
  setTimeout(() => AudioFX.playSFX('cash'), 180);
  hooks.spawnSparkles();

  let dealSummary;
  if (cust.type === 'sell') {
    const wasInspected = car.inspected;
    car.paidPrice = finalPrice;
    car.defectsRevealed = true;
    car.inspected = true;
    state.garage.push(car);
    hooks.changeCash(-finalPrice);
    state.dayLog.buys += 1;
    state.dayLog.buySpent += finalPrice;
    state.stats.totalBuys += 1;

    dealSummary = {
      mode: 'buy_from_customer',
      car,
      custName: cust.name,
      finalPrice,
      wasInspected,
      diffVsMarket: car.realValue - finalPrice
    };
  } else {
    const totalCost = car.paidPrice + car.spentUpgrades;
    const profit = finalPrice - totalCost;
    state.garage = state.garage.filter((c) => c.uid !== car.uid);
    hooks.changeCash(finalPrice);
    state.dayLog.sells += 1;
    state.dayLog.sellEarned += finalPrice;
    state.stats.totalSells += 1;
    state.stats.totalProfit += profit;
    if (profit > state.stats.bestDealProfit) state.stats.bestDealProfit = profit;

    let repDelta = 0;
    if (car.defects.length === 0 && car.washed) repDelta = 5;
    else if (car.defects.length === 0) repDelta = 2;
    else if (cust.archetypeId === 'elder' || cust.archetypeId === 'vip') repDelta = -4;
    state.reputation = clamp(state.reputation + repDelta, 0, 100);

    dealSummary = {
      mode: 'sell_to_customer',
      car,
      custName: cust.name,
      finalPrice,
      totalCost,
      profit,
      repDelta
    };
  }

  state.currentCustomer = null;
  saveState();
  hooks.renderHUD();
  hooks.renderGarage();
  hooks.renderShop();
  hooks.openContractModal(dealSummary);
}

export function advanceToNextCustomer() {
  state.customerIndex += 1;
  if (state.customerIndex >= state.customersPerDay) {
    openEndOfDay();
  } else {
    state.currentCustomer = spawnCustomer(state);
    AudioFX.playSFX('bell');
    AudioFX.playVoice(state.currentCustomer.archetypeId, 'greet');
    saveState();
    hooks.renderAll();
  }
}

function syncActiveBuyerValuation(car) {
  const cust = state.currentCustomer;
  if (!cust || cust.type !== 'buy' || cust.carUid !== car.uid || cust.leftAngry) return;
  const oldReal = Math.max(1, cust._lastRealValue || car.realValue);
  recalcCarValues(car, state);
  const ratio = car.realValue / oldReal;
  if (ratio > 1.01) {
    cust.secretLimit = Math.round(cust.secretLimit * ratio);
    cust.currentOffer = Math.round(cust.currentOffer * ratio);
    cust.sliderMin = cust.currentOffer;
    cust.sliderMax = Math.round(Math.max(cust.currentOffer * 1.6, car.realValue * 1.55));
    cust.playerOffer = clamp(Math.round(cust.playerOffer * ratio), cust.sliderMin, cust.sliderMax);
  }
  cust._lastRealValue = car.realValue;
}

export function washCar(uid) {
  const car = state.garage.find((c) => c.uid === uid);
  if (!car || car.washed) return;
  const cost = getWashCost(state);
  if (state.cash < cost) {
    hooks.showToast('پول نقد برای کارواش کافی نیست!');
    return;
  }
  if (state.currentCustomer?.carUid === uid) state.currentCustomer._lastRealValue = car.realValue;
  hooks.changeCash(-cost);
  car.washed = true;
  car.spentUpgrades += cost;
  state.dayLog.extraSpent += cost;
  recalcCarValues(car, state);
  syncActiveBuyerValuation(car);
  AudioFX.playSFX('wash');
  hooks.showToast(`${car.modelName} برق افتاد و ارزشش بالا رفت!`);
  saveState();
  hooks.renderAll();
}

export function repairDefect(uid, defectId) {
  const car = state.garage.find((c) => c.uid === uid);
  if (!car) return;
  const idx = car.defects.findIndex((d) => d.id === defectId && d.repairable);
  if (idx === -1) return;
  const def = car.defects[idx];
  const cost = getRepairCost(def.repairCost, state);
  if (state.cash < cost) {
    hooks.showToast('موجودی برای این تعمیر کافی نیست!');
    return;
  }
  if (state.currentCustomer?.carUid === uid) state.currentCustomer._lastRealValue = car.realValue;
  hooks.changeCash(-cost);
  car.spentUpgrades += cost;
  state.dayLog.extraSpent += cost;
  car.defects.splice(idx, 1);
  recalcCarValues(car, state);
  syncActiveBuyerValuation(car);
  AudioFX.playSFX('repair');
  hooks.showToast(`«${def.label}» برطرف شد!`);
  saveState();
  hooks.renderAll();
}

export function repairAllDefects(uid) {
  const car = state.garage.find((c) => c.uid === uid);
  if (!car) return;
  const repairables = car.defects.filter((d) => d.repairable);
  if (!repairables.length) return;
  const total = repairables.reduce((s, d) => s + getRepairCost(d.repairCost, state), 0);
  if (state.cash < total) {
    hooks.showToast('موجودی برای تعمیر کامل کافی نیست!');
    return;
  }
  if (state.currentCustomer?.carUid === uid) state.currentCustomer._lastRealValue = car.realValue;
  hooks.changeCash(-total);
  car.spentUpgrades += total;
  state.dayLog.extraSpent += total;
  car.defects = car.defects.filter((d) => !d.repairable);
  recalcCarValues(car, state);
  syncActiveBuyerValuation(car);
  AudioFX.playSFX('repair');
  hooks.showToast(`همه‌ی عیب‌های قابل‌تعمیر ${car.modelName} رفع شد!`);
  saveState();
  hooks.renderAll();
}

export function upgradeShop() {
  const next = SHOP_LEVELS.find((l) => l.level === state.shopLevel + 1);
  if (!next) return;
  if (state.cash < next.cost) {
    hooks.showToast('سرمایه کافی برای ارتقای نمایشگاه نداری!');
    return;
  }
  hooks.changeCash(-next.cost);
  state.shopLevel = next.level;
  state.reputation = clamp(state.reputation + 10, 0, 100);
  AudioFX.playSFX('cash');
  hooks.spawnSparkles();
  hooks.showToast(`تبریک! بنگاه به سطح ${faNum(next.level)} (${next.tierTitle}) ارتقا یافت!`);
  saveState();
  hooks.renderAll();
}

export function upgradeGarage() {
  const next = GARAGE_LEVELS.find((g) => g.level === state.garageLevel + 1);
  if (!next) return;
  if (state.cash < next.cost) {
    hooks.showToast('سرمایه کافی برای گسترش پارکینگ نداری!');
    return;
  }
  hooks.changeCash(-next.cost);
  state.garageLevel = next.level;
  AudioFX.playSFX('cash');
  hooks.showToast(`ظرفیت پارکینگ به ${faNum(next.capacity)} خودرو افزایش یافت!`);
  saveState();
  hooks.renderAll();
}

export function hireStaff(staffId) {
  const cfg = STAFF_UPGRADES.find((u) => u.id === staffId);
  if (!cfg || state.staff[staffId]) return;
  if (state.cash < cfg.cost) {
    hooks.showToast('موجودی برای این استخدام کافی نیست!');
    return;
  }
  hooks.changeCash(-cfg.cost);
  state.staff[staffId] = true;
  AudioFX.playSFX('cash');
  hooks.showToast(`${cfg.name} فعال شد!`);
  saveState();
  hooks.renderAll();
}

export function openEndOfDay() {
  state.dayEnded = true;
  state.currentCustomer = null;
  AudioFX.playSFX('bell');
  saveState();
  hooks.openDayEndModal();
}

export function payLoan() {
  if (state.loanDebt => 0 || state.cash < state.loanDebt) return;
  const amt = state.loanDebt;
  state.loanDebt = 0;
  hooks.changeCash(-amt);
  AudioFX.playSFX('cash');
  hooks.showToast('وام اضطراری کاملاً تسویه شد!');
  saveState();
  if (state.dayEnded) hooks.openDayEndModal();
  hooks.renderShop();
}

export function takeEmergencyLoan() {
  if (state.loanDebt > 0) return;
  state.loanDebt = LOAN_REPAY;
  hooks.changeCash(LOAN_AMOUNT);
  AudioFX.playSFX('cash');
  hooks.showToast(`وام ${faNum(LOAN_AMOUNT)} میلیونی واریز شد!`);
  saveState();
  hooks.openDayEndModal();
  hooks.renderShop();
}

export function quickAuctionCar(uid) {
  const car = state.garage.find((c) => c.uid === uid);
  if (!car) return;
  const price = Math.max(60, Math.round(car.realValue * 0.75));
  const profit = price - (car.paidPrice + car.spentUpgrades);
  state.garage = state.garage.filter((c) => c.uid !== uid);
  hooks.changeCash(price);
  state.dayLog.sells += 1;
  state.dayLog.sellEarned += price;
  state.stats.totalSells += 1;
  state.stats.totalProfit += profit;
  AudioFX.playSFX('stamp');
  hooks.showToast(`${car.modelName} به قیمت فوری ${faMillion(price)} حراج شد.`);
  saveState();
  hooks.renderGarage();
  hooks.openDayEndModal();
}

export function startNextDay() {
  const rent = getDailyRent(state);
  if (state.cash < rent) return;
  hooks.changeCash(-rent);
  state.stats.totalProfit -= rent;
  state.day += 1;
  state.customersPerDay = randInt(4, 5);
  state.customerIndex = 0;
  state.hadBuyerToday = false;
  state.dayEnded = false;
  state.newspaperReadToday = false;
  state.dayLog = { buys: 0, buySpent: 0, sells: 0, sellEarned: 0, extraSpent: 0 };

  const news = pick(MARKET_NEWS);
  state.dailyNewsId = news.id;
  state.garage.forEach((c) => recalcCarValues(c, state));
  state.currentCustomer = spawnCustomer(state);

  saveState();
  hooks.renderAll();
  hooks.openNewspaperModal(true);
}

===FILE:src/ui.js===
import { ASSETS, SHOP_LEVELS, GARAGE_LEVELS, STAFF_UPGRADES, LOAN_AMOUNT, LOAN_REPAY } from './data.js';
import { AudioFX } from './audio.js';
import { icon } from './icons.js';
import {
  state,
  saveState,
  faNum,
  faMillion,
  formatCarYear,
  clamp,
  getFullShopTitle,
  getGarageCapacity,
  getDailyRent,
  getInspectCost,
  getWashCost,
  getRepairCost,
  getDailyNews,
  getCustomerCar,
  getCustomerMood,
  recalcCarValues
} from './state.js';
import {
  testEngine,
  inspectCurrentCar,
  confrontSeller,
  submitOffer,
  calmWithTea,
  acceptCurrentOffer,
  dismissCustomer,
  advanceToNextCustomer,
  washCar,
  repairDefect,
  repairAllDefects,
  upgradeShop,
  upgradeGarage,
  hireStaff,
  openEndOfDay,
  payLoan,
  takeEmergencyLoan,
  quickAuctionCar,
  startNextDay
} from './bargain.js';

function attachImgFallback(imgEl, expectedPath) {
  if (!imgEl) return;
  imgEl.onerror = () => {
    const box = document.createElement('div');
    box.className = 'missing-asset-box';
    box.textContent = `Missing: ${expectedPath}`;
    imgEl.replaceWith(box);
  };
}

export function renderHUD({ activeScene, onSwitchScene, onOpenNews, onToggleMute }) {
  const hud = document.getElementById('gameHud');
  const shownIdx = Math.min(state.customerIndex + 1, state.customersPerDay);
  const cap = getGarageCapacity(state);

  hud.innerHTML = `
    <div class="hud-group">
      <div class="shop-sign-pill" title="${getFullShopTitle(state)}">
        ${icon('shop')}
        <span>${getFullShopTitle(state)}</span>
      </div>
      <div class="hud-badge">
        ${icon('calendar')}
        <span>روز ${faNum(state.day)}</span>
        <span style="opacity:0.45">|</span>
        <span>مشتری ${faNum(shownIdx)}/${faNum(state.customersPerDay)}</span>
      </div>
    </div>

    <div class="hud-group">
      <div class="cash-pill" id="cashBox">
        ${icon('cash', 'lg')}
        <span id="hudCash">${faMillion(state.cash)}</span>
      </div>
      <div class="hud-badge" title="اعتبار بنگاه">
        ${icon('star')}
        <span>${faNum(state.reputation)}</span>
      </div>
    </div>

    <div class="hud-group">
      <button class="hud-nav-btn ${activeScene === 'desk' ? 'active' : ''}" data-scene="desk">
        ${icon('desk')}
        <span>میز</span>
      </button>
      <button class="hud-nav-btn ${activeScene === 'garage' ? 'active' : ''}" data-scene="garage">
        <span class="hud-count-dot">${faNum(state.garage.length)}/${faNum(cap)}</span>
        ${icon('garage')}
        <span>پارکینگ</span>
      </button>
      <button class="hud-nav-btn ${activeScene === 'shop' ? 'active' : ''}" data-scene="shop">
        ${icon('shop')}
        <span>ارتقا</span>
      </button>
      <button class="hud-nav-btn icon-only" id="btnHudNews" title="روزنامه امروز">
        ${icon('news')}
      </button>
      <button class="hud-nav-btn icon-only" id="btnHudCloseShop" title="بستن مغازه">
        ${icon('moon')}
      </button>
      <button class="hud-nav-btn icon-only" id="btnHudMute" title="قطع و وصل صدا">
        ${icon(state.audio.muted ? 'sound_off' : 'sound_on')}
      </button>
    </div>
  `;

  hud.querySelectorAll('[data-scene]').forEach((btn) => {
    btn.onclick = () => onSwitchScene(btn.getAttribute('data-scene'));
  });
  document.getElementById('btnHudNews').onclick = onOpenNews;
  document.getElementById('btnHudCloseShop').onclick = () => {
    AudioFX.playSFX('click');
    openEndOfDay();
  };
  document.getElementById('btnHudMute').onclick = onToggleMute;
}

export function renderDesk(shockAnimate = false) {
  const container = document.getElementById('scene-desk');
  const cust = state.currentCustomer;
  const bgPath = ASSETS.background(state.shopLevel);

  if (!cust) {
    container.innerHTML = `
      <div class="desk-scene" style="background-image:url('${bgPath}'); align-items:center; justify-content:center;">
        <div class="modal-paper" style="text-align:center; max-width:360px; position:relative; z-index:4;">
          <div style="font-size:1.05rem; font-weight:900;">مشتری دیگری در مغازه نیست</div>
          <p style="font-size:0.8rem; font-weight:700; color:var(--ink-muted); margin:0;">
            وقت بستن کرکره و حساب‌کتاب دخل و خرج امروز است.
          </p>
          <button class="gbtn gbtn-teal" id="btnReopenDayEnd">${icon('calendar')} مشاهده دفتر دخل و خرج</button>
        </div>
      </div>
    `;
    const b = document.getElementById('btnReopenDayEnd');
    if (b) b.onclick = openEndOfDay;
    return;
  }

  const car = getCustomerCar(cust);
  if (!car) {
    advanceToNextCustomer();
    return;
  }

  const isSeller = cust.type === 'sell';
  const pct = Math.round((cust.patience / cust.maxPatience) * 100);
  const mood = getCustomerMood(cust);
  const barColor = pct >= 60 ? '#22c55e' : (pct >= 30 ? '#f59e0b' : '#ef4444');
  const carPath = ASSETS.car(car.modelId);
  const charPath = ASSETS.character(cust.archetypeId, mood);
  const shortYear = formatCarYear(car.year);

  // نوار ابزار پایین صحنه نمایشگاه (تست استارت، کارشناسی، مچ‌گیری)
  let floorBarHtml = '';
  if (isSeller) {
    const inspectCost = getInspectCost(state);
    const hasMechDefect = car.defects.some((d) => d.engineClue);
    const canConfront = car.inspected && cust.lied && !cust.confronted && !cust.leftAngry;

    const engineBadge = !car.engineTested
      ? `<button class="gbtn gbtn-sm gbtn-wood" id="btnTestEngine" ${cust.leftAngry ? 'disabled' : ''}>${icon('key')} تست استارت (رایگان)</button>`
      : `<span class="status-badge ${hasMechDefect ? 'warn' : 'ok'}">${icon('key')} ${hasMechDefect ? 'صدای موتور خراب!' : 'موتور نرم روشن شد'}</span>`;

    if (!car.inspected) {
      floorBarHtml = `
        <div class="inspect-tools">
          ${engineBadge}
          <button class="gbtn gbtn-sm gbtn-teal" id="btnInspectPaid" ${state.cash < inspectCost || cust.leftAngry ? 'disabled' : ''}>
            ${icon('inspect')} کارشناسی (${faNum(inspectCost)} م)
          </button>
          <button class="gbtn gbtn-sm gbtn-gold" id="btnInspectAd" ${cust.leftAngry ? 'disabled' : ''}>
            ${icon('ad')} کارشناسی رایگان
          </button>
        </div>
      `;
    } else {
      floorBarHtml = `
        <div class="inspect-tools">
          <span class="status-badge ok">ارزش بازار: ${faMillion(car.realValue)}</span>
          <div class="badge-list">
            ${car.defects.length === 0
              ? '<span class="status-badge ok">سالم و بی‌رنگ</span>'
              : car.defects.map((d) => `<span class="status-badge bad">${d.label}</span>`).join('')}
          </div>
          ${canConfront ? `<button class="gbtn gbtn-sm gbtn-confront" id="btnConfront">${icon('confront')} مچشو بگیر!</button>` : ''}
        </div>
      `;
    }
  } else {
    const totalCost = car.paidPrice + car.spentUpgrades;
    floorBarHtml = `
      <div class="inspect-tools">
        <span class="status-badge unk">تمام‌شده: ${faMillion(totalCost)}</span>
        <span class="status-badge ok">ارزش روز: ${faMillion(car.realValue)}</span>
        <div class="badge-list">
          ${car.defects.length === 0
            ? '<span class="status-badge ok">سالم و بی‌رنگ</span>'
            : car.defects.map((d) => `<span class="status-badge warn">${d.label}</span>`).join('')}
        </div>
      </div>
    `;
  }

  let profitChipHtml = '';
  if (!isSeller) {
    const diff = cust.playerOffer - (car.paidPrice + car.spentUpgrades);
    const cls = diff > 0 ? 'pos' : (diff < 0 ? 'neg' : 'zero');
    const txt = diff > 0 ? `+${faNum(diff)} میلیون سود` : (diff < 0 ? `-${faNum(Math.abs(diff))} میلیون زیان` : 'سر به سر');
    profitChipHtml = `<span class="profit-chip ${cls}" id="liveProfitChip">${txt}</span>`;
  }

  const offerTooHighForCash = isSeller && cust.playerOffer > state.cash;
  const acceptTooHighForCash = isSeller && cust.currentOffer > state.cash;

  container.innerHTML = `
    <div class="desk-scene" style="background-image:url('${bgPath}');">
      <!-- بخش نمایشگاه (راست و مرکز) <--
      <div class="showroom-floor">
        ${cust.leftAngry ? '<div class="angry-stamp">قهر کرد!</div>' : ''}

        <div class="floor-top-strip">
          <span class="deal-pill ${isSeller ? '' : 'buy'}">
            ${icon(isSeller ? 'key' : 'cash')}
            <span>${isSeller ? 'فروشنده (می‌خری)' : 'خریدار (می‌فروشی)'}</span>
          </span>
          <div class="car-plate-pill">
            <span>${car.modelName}</span>
            <span class="plate-sep">|</span>
            <span>مدل ${shortYear}</span>
            <span class="plate-sep">|</span>
            <span>${faNum(car.mileage)} هزار تا</span>
            ${car.washed ? `<span class="washed-tag">${icon('wash')} تمیز</span>` : ''}
          </div>
        </div>

        <div class="stage-middle">
          <div class="char-zone">
            <div class="speech-bubble">${cust.dialogue}</div>
            <img id="deskCharImg" class="char-sprite ${shockAnimate ? 'shock-bounce' : ''}" src="${charPath}" alt="${cust.name}" />
            <div class="char-nameplate">
              <div class="nameplate-top">
                <span>${cust.name}</span>
                <span class="arch-pill ${cust.archetypeId === 'vip' ? 'vip' : ''}">${cust.archetypeTitle}</span>
              </div>
              <div class="patience-row">
                <span>اعصاب</span>
                <div class="patience-track" id="patienceTrack">
                  <div class="patience-fill" style="width:${pct}%; background:${barColor};"></div>
                </div>
                <span>${faNum(pct)}٪</span>
              </div>
            </div>
          </div>

          <div class="car-zone">
            <div class="car-sprite-wrap ${car.washed ? 'washed' : ''}">
              <img id="deskCarImg" class="car-sprite" src="${carPath}" alt="${car.modelName}" />
            </div>
          </div>
        </div>

        <div class="floor-bottom-bar">
          ${floorBarHtml}
        </div>
      </div>

      <!-- کنسول چوبی چانه‌زنی (سمت چپ) <--
      <aside class="bargain-console">
        <div class="clipboard-sheet">
          ${cust.leftAngry ? `
            <div style="text-align:center; margin:auto 0; display:flex; flex-direction:column; gap:10px;">
              <div style="font-size:0.9rem; font-weight:900; color:var(--red);">
                حوصله ${cust.name} سر رفت و معامله بهم خورد!
              </div>
              ${!cust.calmedWithTea ? `
                <button class="gbtn gbtn-gold" id="btnCalmTea">${icon('tea')} آرام کردن با چایی (تبلیغ)</button>
              ` : ''}
              <button class="gbtn gbtn-teal" id="btnNextAfterAngry">مشتری بعدی</button>
            </div>
          ` : `
            <div class="offer-banner">
              <span class="offer-label">${isSeller ? 'قیمت پیشنهادی فروشنده' : 'قیمت پیشنهادی خریدار'}</span>
              <span class="offer-amount">${faMillion(cust.currentOffer)}</span>
            </div>

            <div class="my-offer-box">
              <span class="my-offer-caption">پیشنهاد تو</span>
              <span class="my-offer-num" id="liveOfferVal">${faMillion(cust.playerOffer)}</span>
              ${profitChipHtml}
            </div>

            <!-- اسلایدر گرادینت قرمز (کمترین) تا سبز (بیشترین) <--
            <div class="gradient-slider-wrap">
              <input
                type="range"
                class="gradient-slider"
                id="priceSlider"
                min="${cust.sliderMin}"
                max="${cust.sliderMax}"
                step="1"
                value="${cust.playerOffer}"
              />
              <div class="slider-bounds">
                <span>${faNum(cust.sliderMin)} م</span>
                <span>${faNum(cust.sliderMax)} م</span>
              </div>
            </div>

            <div class="hint-warn" id="cashHint" style="display:${offerTooHighForCash ? 'block' : 'none'};">
              بیشتر از موجودی نقدت (${faMillion(state.cash)}) است!
            </div>

            <div class="console-actions">
              <button class="gbtn gbtn-teal" id="btnSubmitOffer" ${offerTooHighForCash ? 'disabled' : ''}>
                ${icon('deal')} ارسال پیشنهاد
              </button>
              <div class="console-row-2">
                <button class="gbtn gbtn-green gbtn-sm" id="btnAcceptOffer" ${acceptTooHighForCash ? 'disabled' : ''}>
                  قبول (${faNum(cust.currentOffer)})
                </button>
                <button class="gbtn gbtn-wood gbtn-sm" id="btnDismiss">
                  ${icon('close')} رد کردن
                </button>
              </div>
            </div>
          `}
        </div>
      </aside>
    </div>
  `;

  attachImgFallback(document.getElementById('deskCharImg'), charPath);
  attachImgFallback(document.getElementById('deskCarImg'), carPath);

  const btnTestEng = document.getElementById('btnTestEngine');
  if (btnTestEng) btnTestEng.onclick = testEngine;

  const btnInspectPaid = document.getElementById('btnInspectPaid');
  if (btnInspectPaid) btnInspectPaid.onclick = () => inspectCurrentCar(false);

  const btnInspectAd = document.getElementById('btnInspectAd');
  if (btnInspectAd) btnInspectAd.onclick = () => inspectCurrentCar(true);

  const btnConfront = document.getElementById('btnConfront');
  if (btnConfront) btnConfront.onclick = confrontSeller;

  if (cust.leftAngry) {
    const teaBtn = document.getElementById('btnCalmTea');
    if (teaBtn) teaBtn.onclick = calmWithTea;
    document.getElementById('btnNextAfterAngry').onclick = dismissCustomer;
    return;
  }

  document.getElementById('priceSlider').oninput = (e) => {
    cust.playerOffer = clamp(Math.round(Number(e.target.value)), cust.sliderMin, cust.sliderMax);
    document.getElementById('liveOfferVal').textContent = faMillion(cust.playerOffer);

    if (isSeller) {
      const tooHigh = cust.playerOffer > state.cash;
      document.getElementById('btnSubmitOffer').disabled = tooHigh;
      document.getElementById('cashHint').style.display = tooHigh ? 'block' : 'none';
    } else {
      const chip = document.getElementById('liveProfitChip');
      if (chip) {
        const diff = cust.playerOffer - (car.paidPrice + car.spentUpgrades);
        chip.className = `profit-chip ${diff > 0 ? 'pos' : (diff < 0 ? 'neg' : 'zero')}`;
        chip.textContent = diff > 0 ? `+${faNum(diff)} میلیون سود` : (diff < 0 ? `-${faNum(Math.abs(diff))} میلیون زیان` : 'سر به سر');
      }
    }
    AudioFX.playSFX('tick');
  };

  document.getElementById('btnSubmitOffer').onclick = submitOffer;
  document.getElementById('btnAcceptOffer').onclick = acceptCurrentOffer;
  document.getElementById('btnDismiss').onclick = dismissCustomer;
}

export function renderGarage(onGoDesk) {
  const container = document.getElementById('scene-garage');
  const cap = getGarageCapacity(state);

  if (state.garage.length === 0) {
    container.innerHTML = `
      <div class="full-panel-scene">
        <div class="scene-header">
          <h2>${icon('garage', 'lg')} پارکینگ اختصاصی (۰ از ${faNum(cap)})</h2>
          <button class="gbtn gbtn-sm gbtn-gold" id="btnBackDeskTop">بازگشت به میز معامله</button>
        </div>
        <div class="game-card" style="margin:auto; text-align:center; max-width:380px; padding:24px;">
          <div style="font-size:0.95rem; font-weight:900;">پارکینگ فعلاً خالی است!</div>
          <div style="font-size:0.78rem; color:var(--ink-muted); font-weight:700;">
            برگرد به میز معامله و اولین ماشینت را با قیمت خوب خریداری کن.
          </div>
          <button class="gbtn gbtn-teal" id="btnGoDeskEmpty">رفتن به میز معامله</button>
        </div>
      </div>
    `;
    document.getElementById('btnBackDeskTop').onclick = onGoDesk;
    document.getElementById('btnGoDeskEmpty').onclick = onGoDesk;
    return;
  }

  const washCost = getWashCost(state);
  const cards = state.garage.map((car) => {
    recalcCarValues(car, state);
    const totalCost = car.paidPrice + car.spentUpgrades;
    const repairables = car.defects.filter((d) => d.repairable);
    const totalRepairCost = repairables.reduce((s, d) => s + getRepairCost(d.repairCost, state), 0);

    const defectBadges = car.defects.length === 0
      ? '<span class="status-badge ok">کاملاً سالم و بی‌رنگ</span>'
      : car.defects.map((d) => `
          <span class="status-badge ${d.repairable ? 'warn' : 'bad'}">
            ${d.label}${d.repairable ? '' : ' (ثابت)'}
          </span>
        `).join('');

    const repairBtns = repairables.map((d) => {
      const c = getRepairCost(d.repairCost, state);
      return `
        <button class="gbtn gbtn-sm gbtn-wood" data-repair="${car.uid}|${d.id}" ${state.cash < c ? 'disabled' : ''}>
          ${icon('repair')} رفع ${d.label.split(' ')[0]} (${faNum(c)} م)
        </button>
      `;
    }).join('');

    return `
      <div class="game-card">
        <div class="garage-top">
          <div class="garage-thumb">
            <img src="${ASSETS.car(car.modelId)}" alt="${car.modelName}" />
          </div>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:3px;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:4px;">
              <strong style="font-size:0.9rem;">${car.modelName}</strong>
              ${car.washed ? `<span class="washed-tag">${icon('wash')} تمیز</span>` : ''}
            </div>
            <div style="font-size:0.72rem; color:var(--ink-muted); font-weight:700;">
              مدل ${formatCarYear(car.year)} • ${car.colorName} • ${faNum(car.mileage)} هزار تا
            </div>
            <div class="badge-list" style="margin-top:2px;">${defectBadges}</div>
          </div>
        </div>

        <div class="garage-money-row">
          <span>تمام‌شده: <strong>${faMillion(totalCost)}</strong></span>
          <span>ارزش روز بازار: <strong style="color:var(--teal-dark)">${faMillion(car.realValue)}</strong></span>
        </div>

        <div class="upgrade-row">
          <button class="gbtn gbtn-sm gbtn-gold" data-wash="${car.uid}" ${car.washed || state.cash < washCost ? 'disabled' : ''}>
            ${icon('wash')} ${car.washed ? 'کارواش شده' : `کارواش و پولیش (${faNum(washCost)} م)`}
          </button>
          ${repairables.length > 1 ? `
            <button class="gbtn gbtn-sm gbtn-teal" data-repair-all="${car.uid}" ${state.cash < totalRepairCost ? 'disabled' : ''}>
              ${icon('repair')} تعمیر کامل (${faNum(totalRepairCost)} م)
            </button>
          ` : ''}
          ${repairBtns}
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="full-panel-scene">
      <div class="scene-header">
        <h2>${icon('garage', 'lg')} پارکینگ اختصاصی (${faNum(state.garage.length)} از ${faNum(cap)})</h2>
        <button class="gbtn gbtn-sm gbtn-gold" id="btnBackDeskTop">بازگشت به میز معامله</button>
      </div>
      <div class="garage-grid">${cards}</div>
    </div>
  `;

  document.getElementById('btnBackDeskTop').onclick = onGoDesk;
  container.querySelectorAll('[data-wash]').forEach((b) => { b.onclick = () => washCar(b.getAttribute('data-wash')); });
  container.querySelectorAll('[data-repair]').forEach((b) => {
    const [uid, defId] = b.getAttribute('data-repair').split('|');
    b.onclick = () => repairDefect(uid, defId);
  });
  container.querySelectorAll('[data-repair-all]').forEach((b) => { b.onclick = () => repairAllDefects(b.getAttribute('data-repair-all')); });
}

export function renderShop({ onGoDesk, onOpenReset }) {
  const container = document.getElementById('scene-shop');
  const nextShop = SHOP_LEVELS.find((l) => l.level === state.shopLevel + 1);
  const nextGarage = GARAGE_LEVELS.find((g) => g.level === state.garageLevel + 1);
  const rent = getDailyRent(state);

  const staffHtml = STAFF_UPGRADES.map((u) => {
    const owned = !!state.staff[u.id];
    return `
      <div class="upgrade-item ${owned ? 'owned' : ''}">
        <div>
          <span class="upgrade-title">${u.name}</span>
          <span class="upgrade-desc">${u.desc}</span>
        </div>
        ${owned
          ? '<span class="status-badge ok">فعال</span>'
          : `<button class="gbtn gbtn-sm gbtn-teal" data-hire="${u.id}" ${state.cash < u.cost ? 'disabled' : ''}>${faNum(u.cost)} م</button>`}
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="full-panel-scene">
      <div class="scene-header">
        <h2>${icon('shop', 'lg')} مدیریت و ارتقای ${getFullShopTitle(state)}</h2>
        <button class="gbtn gbtn-sm gbtn-gold" id="btnBackDeskShop">بازگشت به میز معامله</button>
      </div>

      <div class="shop-columns">
        <!-- ستون راست: ارتقاها و پرسنل <--
        <div class="game-card">
          <div style="font-size:0.86rem; font-weight:900; color:var(--wood-dark);">ارتقای نمایشگاه و پرسنل</div>

          <div class="upgrade-item ${!nextShop ? 'owned' : ''}">
            <div>
              <span class="upgrade-title">سطح نمایشگاه: ${faNum(state.shopLevel)} از ۳</span>
              <span class="upgrade-desc">${nextShop ? `${nextShop.tierTitle}: ${nextShop.desc}` : 'بالاترین سطح اتوگالری فعال است!'}</span>
            </div>
            ${nextShop
              ? `<button class="gbtn gbtn-sm gbtn-gold" id="btnUpgradeShop" ${state.cash < nextShop.cost ? 'disabled' : ''}>${faNum(nextShop.cost)} م</button>`
              : '<span class="status-badge ok">حداکثر</span>'}
          </div>

          <div class="upgrade-item ${!nextGarage ? 'owned' : ''}">
            <div>
              <span class="upgrade-title">ظرفیت پارکینگ: ${faNum(getGarageCapacity(state))} خودرو</span>
              <span class="upgrade-desc">${nextGarage ? `افزایش ظرفیت به ${faNum(nextGarage.capacity)} جای پارک.` : 'ظرفیت پارکینگ کامل است!'}</span>
            </div>
            ${nextGarage
              ? `<button class="gbtn gbtn-sm gbtn-gold" id="btnUpgradeGarage" ${state.cash < nextGarage.cost ? 'disabled' : ''}>${faNum(nextGarage.cost)} م</button>`
              : '<span class="status-badge ok">حداکثر</span>'}
          </div>

          ${staffHtml}
        </div>

        <!-- ستون چپ: آمار، بدهی و صدا <--
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${state.loanDebt > 0 ? `
            <div class="game-card" style="background:var(--gold-soft); border-color:var(--gold); flex-direction:row; align-items:center; justify-content:space-between;">
              <div>
                <div style="font-size:0.82rem; font-weight:900;">بدهی وام اضطراری</div>
                <div style="font-size:0.78rem; font-weight:800; color:var(--red);">${faMillion(state.loanDebt)}</div>
              </div>
              <button class="gbtn gbtn-sm gbtn-green" id="btnShopPayLoan" ${state.cash >= state.loanDebt ? '' : 'disabled'}>تسویه کامل</button>
            </div>
          ` : ''}

          <div class="game-card">
            <div style="font-size:0.84rem; font-weight:900; color:var(--wood-dark);">کارنامه بنگاه</div>
            <div class="stats-grid">
              <div class="stat-box">
                <div class="stat-label">اعتبار</div>
                <div class="stat-val" style="color:var(--brass)">${faNum(state.reputation)} / ۱۰۰</div>
              </div>
              <div class="stat-box">
                <div class="stat-label">سود خالص کل</div>
                <div class="stat-val" style="color:${state.stats.totalProfit >= 0 ? 'var(--green)' : 'var(--red)'}">${faMillion(state.stats.totalProfit)}</div>
              </div>
              <div class="stat-box">
                <div class="stat-label">خرید / فروش</div>
                <div class="stat-val">${faNum(state.stats.totalBuys)} / ${faNum(state.stats.totalSells)}</div>
              </div>
              <div class="stat-box">
                <div class="stat-label">مچ‌گیری</div>
                <div class="stat-val" style="color:var(--teal-dark)">${faNum(state.stats.liarsCaught || 0)} بار</div>
              </div>
            </div>
            <div class="ledger-row"><span>اجاره روزانه فعلی:</span><strong style="color:var(--red)">${faMillion(rent)}</strong></div>
            <div class="ledger-row" style="border:none;"><span>بهترین سود تک‌معامله:</span><strong style="color:var(--green)">${faMillion(state.stats.bestDealProfit)}</strong></div>
          </div>

          <div class="game-card">
            <div style="font-size:0.82rem; font-weight:900; color:var(--wood-dark);">تنظیمات صدا و ذخیره</div>
            <div class="volume-row">
              <span>موسیقی متن</span>
              <input type="range" id="volBgm" min="0" max="1" step="0.05" value="${state.audio.bgmVolume}" />
            </div>
            <div class="volume-row">
              <span>افکت‌ها و صداپیشگی</span>
              <input type="range" id="volSfx" min="0" max="1" step="0.05" value="${state.audio.sfxVolume}" />
            </div>
            <div style="display:flex; align-items:center; justify-content:space-between; margin-top:4px;">
              <span style="font-size:0.72rem; font-weight:800; color:var(--green);">ذخیره خودکار فعال است</span>
              <button class="gbtn gbtn-sm gbtn-red" id="btnOpenReset">شروع مجدد</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btnBackDeskShop').onclick = onGoDesk;

  const upShop = document.getElementById('btnUpgradeShop');
  if (upShop) upShop.onclick = upgradeShop;

  const upGarage = document.getElementById('btnUpgradeGarage');
  if (upGarage) upGarage.onclick = upgradeGarage;

  container.querySelectorAll('[data-hire]').forEach((b) => {
    b.onclick = () => hireStaff(b.getAttribute('data-hire'));
  });

  const payBtn = document.getElementById('btnShopPayLoan');
  if (payBtn) payBtn.onclick = payLoan;

  document.getElementById('volBgm').oninput = (e) => {
    const v = Number(e.target.value);
    state.audio.bgmVolume = v;
    AudioFX.setBgmVolume(v);
    saveState();
  };

  document.getElementById('volSfx').oninput = (e) => {
    const v = Number(e.target.value);
    state.audio.sfxVolume = v;
    AudioFX.setSfxVolume(v);
    saveState();
  };

  document.getElementById('btnOpenReset').onclick = onOpenReset;
}

export function renderWelcomeModal(onStart) {
  const modal = document.getElementById('modalWelcome');
  const body = document.getElementById('modalWelcomeBody');
  const suggestions = ['اعتماد', 'پارس', 'ستاره', 'تهران', 'مشتی'];

  body.innerHTML = `
    <div style="font-size:0.82rem; font-weight:800; color:#fde68a;">خوش آمدی به دنیای خرید و فروش ماشین!</div>
    <div class="signboard-preview">
      <div class="signboard-sub">تابلوی رسمی نمایشگاه شما</div>
      <div class="signboard-main" id="liveSignPreview">اتوگالری اعتماد</div>
    </div>
    <div style="font-size:0.8rem; font-weight:700;">اسم دلخواه بنگاهت رو بنویس تا تابلوش رو بزنیم سر درِ مغازه:</div>
    <input type="text" class="shop-name-input" id="inputShopName" maxlength="18" placeholder="مثلاً: اعتماد، پارس، کارن..." value="اعتماد" />
    <div class="name-chips">
      ${suggestions.map((s) => `<button type="button" class="name-chip" data-suggest="${s}">${s}</button>`).join('')}
    </div>
    <button class="gbtn gbtn-gold" id="btnStartCareer" style="width:100%; max-width:340px; font-size:0.9rem;">
      ${icon('key')} نصب تابلو و باز کردن کرکره مغازه!
    </button>
  `;

  const input = document.getElementById('inputShopName');
  const preview = document.getElementById('liveSignPreview');

  const syncPreview = () => {
    const val = input.value.trim() || 'اعتماد';
    preview.textContent = `اتوگالری ${val}`;
  };

  input.oninput = syncPreview;
  body.querySelectorAll('[data-suggest]').forEach((chip) => {
    chip.onclick = () => {
      AudioFX.playSFX('click');
      input.value = chip.getAttribute('data-suggest');
      syncPreview();
    };
  });

  document.getElementById('btnStartCareer').onclick = () => {
    const chosen = input.value.trim() || 'اعتماد';
    modal.classList.remove('open');
    onStart(chosen);
  };

  modal.classList.add('open');
}

export function renderNewspaperModal(isMorningStart = false) {
  const modal = document.getElementById('modalNewspaper');
  const body = document.getElementById('modalNewspaperBody');
  const news = getDailyNews(state);
  const shopTitle = getFullShopTitle(state);

  const trendColor = news.dollarTrend === 'up' ? 'var(--red)' : (news.dollarTrend === 'down' ? 'var(--green)' : 'var(--teal-dark)');

  body.innerHTML = `
    <div class="news-masthead">
      <div class="news-meta">شماره ${faNum(100 + state.day)} • روز کاری ${faNum(state.day)}</div>
      <div class="news-title-main">روزنامه صبح خودرو</div>
      <div class="news-meta">ویژه نمایشگاه‌داران</div>
    </div>

    <div class="news-body-grid">
      <div class="news-main-col">
        <p class="news-subhead">${news.subhead}</p>
        <h2 class="news-headline">${news.headline}</h2>
        <p class="news-article">${news.article}</p>
        <div class="news-effect-stamp">
          ${icon('news')} ${news.effectSummary}
        </div>
      </div>

      <div class="news-side-col">
        <div class="market-board">
          <div class="market-board-title">تابلوی شاخص بازار امروز</div>
          <div class="market-row"><span>نرخ ارز (دلار):</span><strong style="color:${trendColor}">${news.dollarRate}</strong></div>
          <div class="market-row"><span>وضعیت معاملات:</span><strong>${news.marketMood}</strong></div>
          <div class="market-row"><span>داغ‌ترین بخش:</span><strong style="color:var(--teal-dark)">${news.hotSegment}</strong></div>
        </div>

        <div class="news-rumor-box">
          <strong>گپ و حاشیه بازار:</strong><br/>
          ${news.sideRumor}
        </div>

        <div class="news-classified">
          آگهی ویژه: «${shopTitle}» آماده خرید نقدی خودروی شما با بالاترین انصاف!
        </div>
      </div>
    </div>

    <button class="gbtn gbtn-teal" id="btnCloseNewspaper" style="align-self:center; min-width:260px;">
      ${icon('tea')} ${isMorningStart ? 'تا کردن روزنامه و باز کردن مغازه' : 'بستن روزنامه'}
    </button>
  `;

  AudioFX.playSFX('paper');
  modal.classList.add('open');

  document.getElementById('btnCloseNewspaper').onclick = () => {
    AudioFX.playSFX('paper');
    modal.classList.remove('open');
    state.newspaperReadToday = true;
    saveState();
    if (isMorningStart && state.currentCustomer) {
      setTimeout(() => {
        AudioFX.playSFX('bell');
        AudioFX.playVoice(state.currentCustomer.archetypeId, 'greet');
      }, 150);
    }
  };
}

export function renderContractModal(summary) {
  const modal = document.getElementById('modalContract');
  const body = document.getElementById('modalContractBody');
  const isLast = state.customerIndex + 1 >= state.customersPerDay;
  const nextLabel = isLast ? 'بستن مغازه و دخل‌وخرج' : 'مشتری بعدی';
  const shopTitle = getFullShopTitle(state);

  if (summary.mode === 'buy_from_customer') {
    const { car, custName, finalPrice, wasInspected, diffVsMarket } = summary;
    let revealHtml = '';
    if (!wasInspected) {
      revealHtml = car.defects.length > 0
        ? `<div style="background:var(--red-bg); border:2px solid var(--red); border-radius:10px; padding:7px; text-align:center;">
             <div style="font-weight:900; color:var(--red); font-size:0.82rem;">ای وای، رکب خوردی!</div>
             <div style="font-size:0.72rem; font-weight:700; margin:2px 0 5px;">بدون کارشناسی خریدی و این عیب‌ها در اومد:</div>
             <div class="badge-list" style="justify-content:center;">${car.defects.map((d) => `<span class="status-badge bad">${d.label}</span>`).join('')}</div>
           </div>`
        : `<div style="background:var(--green-bg); border:2px solid var(--green); border-radius:10px; padding:7px; text-align:center;">
             <div style="font-weight:900; color:var(--green); font-size:0.82rem;">شانس آوردی! ماشین کاملاً سالم و بی‌رنگ بود!</div>
           </div>`;
    } else {
      revealHtml = `<div class="badge-list" style="justify-content:center;">
        ${car.defects.length === 0 ? '<span class="status-badge ok">سالم و بی‌رنگ</span>' : car.defects.map((d) => `<span class="status-badge warn">${d.label}</span>`).join('')}
      </div>`;
    }

    body.innerHTML = `
      <h3 class="modal-title">مبایعه‌نامه خرید — ${shopTitle}</h3>
      <div class="contract-stamp">خریداری شد!</div>
      <div class="ledger-row"><span>خودرو:</span><span>${car.modelName} (مدل ${formatCarYear(car.year)})</span></div>
      <div class="ledger-row"><span>فروشنده:</span><span>${custName}</span></div>
      <div class="ledger-row"><span>مبلغ خرید:</span><span style="color:var(--red)">${faMillion(finalPrice)}</span></div>
      <div class="ledger-row"><span>ارزش واقعی بازار:</span><span style="color:var(--teal-dark)">${faMillion(car.realValue)}</span></div>
      <div class="ledger-row"><span>اختلاف با بازار:</span><span style="color:${diffVsMarket >= 0 ? 'var(--green)' : 'var(--red)'}">${diffVsMarket >= 0 ? `${faMillion(diffVsMarket)} زیر قیمت!` : `${faMillion(Math.abs(diffVsMarket))} بالای قیمت`}</span></div>
      ${revealHtml}
      <button class="gbtn gbtn-teal" style="margin-top:4px;" id="btnContractNext">${nextLabel}</button>
    `;
  } else {
    const { car, custName, finalPrice, totalCost, profit, repDelta } = summary;
    body.innerHTML = `
      <h3 class="modal-title">مبایعه‌نامه فروش — ${shopTitle}</h3>
      <div class="contract-stamp sold">فروخته شد!</div>
      <div class="ledger-row"><span>خودرو:</span><span>${car.modelName} (مدل ${formatCarYear(car.year)})</span></div>
      <div class="ledger-row"><span>خریدار:</span><span>${custName}</span></div>
      <div class="ledger-row"><span>تمام‌شده:</span><span>${faMillion(totalCost)}</span></div>
      <div class="ledger-row"><span>مبلغ فروش:</span><span style="color:var(--green)">${faMillion(finalPrice)}</span></div>
      ${repDelta !== 0 ? `<div class="ledger-row"><span>تغییر اعتبار بنگاه:</span><span style="color:${repDelta > 0 ? 'var(--green)' : 'var(--red)'}">${repDelta > 0 ? `+${faNum(repDelta)}` : `-${faNum(Math.abs(repDelta))}`} امتیاز</span></div>` : ''}
      <div class="ledger-row total">
        <span>نتیجه معامله:</span>
        <span style="color:${profit >= 0 ? 'var(--green)' : 'var(--red)'}">${profit >= 0 ? `+${faMillion(profit)} سود` : `-${faMillion(Math.abs(profit))} زیان`}</span>
      </div>
      <button class="gbtn gbtn-teal" style="margin-top:4px;" id="btnContractNext">${nextLabel}</button>
    `;
  }

  modal.classList.add('open');
  document.getElementById('btnContractNext').onclick = () => {
    AudioFX.playSFX('click');
    modal.classList.remove('open');
    advanceToNextCustomer();
  };
}

export function renderDayEndModal(onResetConfirmed) {
  const modal = document.getElementById('modalDayEnd');
  const body = document.getElementById('modalDayEndBody');
  const rent = getDailyRent(state);
  const canPayRent = state.cash >= rent;
  const isBankrupt = !canPayRent && state.loanDebt > 0 && state.garage.length === 0;

  if (isBankrupt) {
    state.gameOver = true;
    saveState();
    body.innerHTML = `
      <h3 class="modal-title" style="color:var(--red);">ورشکست شدی!</h3>
      <p style="text-align:center; font-size:0.82rem; font-weight:800; line-height:1.65; margin:0;">
        کرکره ${getFullShopTitle(state)} پایین کشیده شد! نه پول اجاره ${faMillion(rent)} رو داری، نه ماشینی تو پارکینگ مونده و بدهی وام هم سر جاشه.
      </p>
      <div class="ledger-row"><span>روزهای فعالیت:</span><span>${faNum(state.day)} روز</span></div>
      <div class="ledger-row"><span>کل خرید / فروش:</span><span>${faNum(state.stats.totalBuys)} / ${faNum(state.stats.totalSells)}</span></div>
      <div class="ledger-row total"><span>سود/زیان کل:</span><span style="color:${state.stats.totalProfit >= 0 ? 'var(--green)' : 'var(--red)'}">${faMillion(state.stats.totalProfit)}</span></div>
      <button class="gbtn gbtn-gold" style="margin-top:5px;" id="btnBankruptRestart">شروع دوباره</button>
    `;
    modal.classList.add('open');
    document.getElementById('btnBankruptRestart').onclick = onResetConfirmed;
    return;
  }

  const log = state.dayLog;
  const loanHtml = state.loanDebt > 0 ? `
    <div style="background:var(--gold-soft); border:1.5px solid var(--gold); border-radius:10px; padding:7px 9px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
      <div style="font-size:0.74rem; font-weight:800;">بدهی وام فعال: <span style="color:var(--red)">${faMillion(state.loanDebt)}</span></div>
      <button class="gbtn gbtn-sm gbtn-green" id="btnDayPayLoan" ${state.cash - rent >= state.loanDebt ? '' : 'disabled'}>تسویه</button>
    </div>
  ` : '';

  let rescueHtml = '';
  if (!canPayRent) {
    const auctionList = state.garage.map((c) => {
      const p = Math.max(60, Math.round(c.realValue * 0.75));
      return `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; background:#fff; border:1.5px solid var(--ink); border-radius:9px; padding:5px 8px; margin-top:5px;">
          <span style="font-size:0.73rem; font-weight:800;">${c.modelName} (مدل ${formatCarYear(c.year)})</span>
          <button class="gbtn gbtn-sm gbtn-red" data-auction="${c.uid}">حراج ${faMillion(p)}</button>
        </div>
      `;
    }).join('');

    rescueHtml = `
      <div style="background:var(--red-bg); border:2px solid var(--red); border-radius:10px; padding:8px;">
        <div style="font-size:0.78rem; font-weight:900; color:var(--red); text-align:center;">
          موجودی برای اجاره‌ی ${faMillion(rent)} کم است!
        </div>
        ${state.loanDebt === 0 ? `<button class="gbtn gbtn-gold" style="width:100%; margin-top:6px;" id="btnTakeLoan">وام فوری ${faNum(LOAN_AMOUNT)} میلیونی (بازپرداخت ${faNum(LOAN_REPAY)})</button>` : ''}
        ${state.garage.length > 0 ? `<div style="font-size:0.71rem; font-weight:800; margin-top:7px;">یا حراج فوری خودرو (۷۵٪ ارزش):</div>${auctionList}` : ''}
      </div>
    `;
  }

  body.innerHTML = `
    <h3 class="modal-title">دفتر دخل و خرج روز ${faNum(state.day)}</h3>
    <div class="ledger-row"><span>خرید خودرو (${faNum(log.buys)}):</span><span style="color:var(--red)">-${faMillion(log.buySpent)}</span></div>
    <div class="ledger-row"><span>فروش خودرو (${faNum(log.sells)}):</span><span style="color:var(--green)">+${faMillion(log.sellEarned)}</span></div>
    <div class="ledger-row"><span>کارشناسی، کارواش و تعمیر:</span><span style="color:var(--orange)">-${faMillion(log.extraSpent)}</span></div>
    <div class="ledger-row"><span>اجاره امروز مغازه:</span><span style="color:var(--red)">-${faMillion(rent)}</span></div>
    <div class="ledger-row total">
      <span>موجودی پس از اجاره:</span>
      <span style="color:${canPayRent ? 'var(--teal-dark)' : 'var(--red)'}">${faMillion(state.cash - rent)}</span>
    </div>
    ${loanHtml}
    ${rescueHtml}
    <button class="gbtn gbtn-teal" style="margin-top:4px;" id="btnStartNextDay" ${canPayRent ? '' : 'disabled'}>
      پرداخت اجاره و شروع روز ${faNum(state.day + 1)}
    </button>
  `;

  modal.classList.add('open');

  const nextBtn = document.getElementById('btnStartNextDay');
  if (nextBtn) {
    nextBtn.onclick = () => {
      modal.classList.remove('open');
      startNextDay();
    };
  }
  const payBtn = document.getElementById('btnDayPayLoan');
  if (payBtn) payBtn.onclick = payLoan;

  const takeBtn = document.getElementById('btnTakeLoan');
  if (takeBtn) takeBtn.onclick = takeEmergencyLoan;

  body.querySelectorAll('[data-auction]').forEach((b) => {
    b.onclick = () => quickAuctionCar(b.getAttribute('data-auction'));
  });
}

===FILE:src/main.js===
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

__BONGAHDAR_PAYLOAD_END__*/