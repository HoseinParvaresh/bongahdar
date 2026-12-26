import { ASSETS } from './data.js';

const INK = '#2b211a';

// مجموعه آیکون‌های تصویرسازی‌شده (PNG شفاف اختصاصی بازی)
const PNG_ICONS = new Set([
  'cash', 'star', 'shop', 'garage', 'news', 'settings',
  'key', 'inspect', 'tea', 'wash', 'repair', 'deal',
  'confront', 'shutter', 'desk', 'trophy', 'store'
]);

// آیکون‌های کمکی بسیار ساده که نیاز به فایل جدا ندارند
const SVG_FALLBACKS = {
  calendar: `<svg viewBox="0 0 32 32"><rect x="4" y="6" width="24" height="22" rx="3" fill="#fdf8ef" stroke="${INK}" stroke-width="2.3"/><rect x="4" y="6" width="24" height="7" rx="2" fill="#dc2626" stroke="${INK}" stroke-width="2.2"/><line x1="10" y1="3.5" x2="10" y2="8.5" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><line x1="22" y1="3.5" x2="22" y2="8.5" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><circle cx="12" cy="19" r="1.8" fill="${INK}"/><circle cx="20" cy="19" r="1.8" fill="${INK}"/></svg>`,
  trophy: `<svg viewBox="0 0 32 32"><path d="M9 5 H23 V12 C23 16.6 19.9 19.8 16 19.8 C12.1 19.8 9 16.6 9 12 Z" fill="#fbbf24" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M9 7 H5.5 C5.5 11.5 7 13.5 9.6 14" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><path d="M23 7 H26.5 C26.5 11.5 25 13.5 22.4 14" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><rect x="13.8" y="19.5" width="4.4" height="4.5" fill="#d97706" stroke="${INK}" stroke-width="2"/><rect x="9.5" y="24" width="13" height="3.5" rx="1.2" fill="#92400e" stroke="${INK}" stroke-width="2"/></svg>`,
  city: `<svg viewBox="0 0 32 32"><path d="M16 4 C10.8 4 7 7.8 7 12.8 C7 19.2 16 28 16 28 C16 28 25 19.2 25 12.8 C25 7.8 21.2 4 16 4 Z" fill="#14b8a6" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="16" cy="12.6" r="3.6" fill="#fef3c7" stroke="${INK}" stroke-width="2"/></svg>`,
  album: `<svg viewBox="0 0 32 32"><rect x="5" y="4" width="22" height="24" rx="3" fill="#fef3c7" stroke="${INK}" stroke-width="2.2"/><rect x="5" y="4" width="5" height="24" rx="1.5" fill="#d97706" stroke="${INK}" stroke-width="2"/><rect x="13" y="9" width="11" height="8" rx="1.5" fill="#99f6e4" stroke="${INK}" stroke-width="1.8"/><path d="M14.5 16 L17.2 13 L19.5 15 L21.2 13.5 L23 16 Z" fill="#0f766e"/><line x1="13" y1="21" x2="23" y2="21" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><line x1="13" y1="24" x2="20" y2="24" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></svg>`,
  medal_bronze: `<svg viewBox="0 0 32 32"><path d="M9 3 H14.5 L16 10 L11.5 10 Z" fill="#b91c1c" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M23 3 H17.5 L16 10 L20.5 10 Z" fill="#dc2626" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="16" cy="19" r="9.5" fill="#ea580c" stroke="${INK}" stroke-width="2.2"/><circle cx="16" cy="19" r="6.5" fill="#fdba74" stroke="#9a3412" stroke-width="1.5"/><circle cx="16" cy="19" r="2.4" fill="#9a3412"/></svg>`,
  medal_silver: `<svg viewBox="0 0 32 32"><path d="M9 3 H14.5 L16 10 L11.5 10 Z" fill="#1d4ed8" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M23 3 H17.5 L16 10 L20.5 10 Z" fill="#2563eb" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="16" cy="19" r="9.5" fill="#94a3b8" stroke="${INK}" stroke-width="2.2"/><circle cx="16" cy="19" r="6.5" fill="#f1f5f9" stroke="#475569" stroke-width="1.5"/><path d="M16 14.3 L17.3 17.2 L20.4 17.6 L18.1 19.7 L18.7 22.8 L16 21.2 L13.3 22.8 L13.9 19.7 L11.6 17.6 L14.7 17.2 Z" fill="#64748b"/></svg>`,
  medal_gold: `<svg viewBox="0 0 32 32"><path d="M9 3 H14.5 L16 10 L11.5 10 Z" fill="#0f766e" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M23 3 H17.5 L16 10 L20.5 10 Z" fill="#14b8a6" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="16" cy="19" r="9.5" fill="#f59e0b" stroke="${INK}" stroke-width="2.2"/><circle cx="16" cy="19" r="6.5" fill="#fef08a" stroke="#b45309" stroke-width="1.5"/><path d="M16 14 L17.5 17.1 L20.9 17.5 L18.4 19.8 L19.1 23.2 L16 21.5 L12.9 23.2 L13.6 19.8 L11.1 17.5 L14.5 17.1 Z" fill="#b45309"/></svg>`,
  help: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#fde68a" stroke="${INK}" stroke-width="2.3"/><path d="M12.5 12.2 A3.7 3.7 0 0 1 19.6 13.5 C19.6 15.8 16 16.4 16 18.8" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/><circle cx="16" cy="22.8" r="1.7" fill="${INK}"/></svg>`,
  sound_on: `<svg viewBox="0 0 32 32"><path d="M5 12 H11 L19 6 V26 L11 20 H5 Z" fill="#f59e0b" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M23 11 Q27 16 23 21" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><path d="M26 8 Q31 16 26 24" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/></svg>`,
  sound_off: `<svg viewBox="0 0 32 32"><path d="M5 12 H11 L19 6 V26 L11 20 H5 Z" fill="#cbd5e1" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><line x1="22" y1="12" x2="29" y2="20" stroke="#dc2626" stroke-width="2.8" stroke-linecap="round"/><line x1="29" y1="12" x2="22" y2="20" stroke="#dc2626" stroke-width="2.8" stroke-linecap="round"/></svg>`,
  close: `<svg viewBox="0 0 32 32"><line x1="8" y1="8" x2="24" y2="24" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><line x1="24" y1="8" x2="8" y2="24" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  plus: `<svg viewBox="0 0 32 32"><line x1="16" y1="7" x2="16" y2="25" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><line x1="7" y1="16" x2="25" y2="16" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></svg>`,
  store: `<svg viewBox="0 0 32 32"><path d="M5 11 L8 5 H24 L27 11 Z" fill="#f59e0b" stroke="${INK}" stroke-width="2.1" stroke-linejoin="round"/><rect x="6" y="11" width="20" height="16" rx="2" fill="#fef3c7" stroke="${INK}" stroke-width="2.2"/><rect x="10" y="16" width="12" height="7" rx="1.5" fill="#14b8a6" stroke="${INK}" stroke-width="1.8"/><path d="M12 11 C12 13.8 10 14.5 8.5 14.5 C7 14.5 5 13.5 5 11" fill="#fde68a" stroke="${INK}" stroke-width="1.6"/><path d="M19.5 11 C19.5 13.8 17.5 14.5 16 14.5 C14.5 14.5 12.5 13.5 12.5 11" fill="#fbbf24" stroke="${INK}" stroke-width="1.6"/><path d="M27 11 C27 13.8 25 14.5 23.5 14.5 C22 14.5 20 13.5 20 11" fill="#fde68a" stroke="${INK}" stroke-width="1.6"/></svg>`
};

export function icon(name, cls = '') {
  if (PNG_ICONS.has(name)) {
    return `<span class="game-icon ${cls}" aria-hidden="true"><img src="${ASSETS.icon(name)}" alt="" draggable="false" /></span>`;
  }
  const svg = SVG_FALLBACKS[name] || SVG_FALLBACKS.help;
  return `<span class="game-icon ${cls}" aria-hidden="true">${svg}</span>`;
}