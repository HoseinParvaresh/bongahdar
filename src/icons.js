import { ASSETS } from './data.js';

const INK = '#2b211a';

// مجموعه آیکون‌های تصویرسازی‌شده (PNG شفاف اختصاصی بازی)
const PNG_ICONS = new Set([
  'cash', 'star', 'shop', 'garage', 'news', 'settings',
  'key', 'inspect', 'tea', 'wash', 'repair', 'deal',
  'confront', 'shutter', 'desk'
]);

// آیکون‌های کمکی بسیار ساده که نیاز به فایل جدا ندارند
const SVG_FALLBACKS = {
  calendar: `<svg viewBox="0 0 32 32"><rect x="4" y="6" width="24" height="22" rx="3" fill="#fdf8ef" stroke="${INK}" stroke-width="2.3"/><rect x="4" y="6" width="24" height="7" rx="2" fill="#dc2626" stroke="${INK}" stroke-width="2.2"/><line x1="10" y1="3.5" x2="10" y2="8.5" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><line x1="22" y1="3.5" x2="22" y2="8.5" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><circle cx="12" cy="19" r="1.8" fill="${INK}"/><circle cx="20" cy="19" r="1.8" fill="${INK}"/></svg>`,
  help: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#fde68a" stroke="${INK}" stroke-width="2.3"/><path d="M12.5 12.2 A3.7 3.7 0 0 1 19.6 13.5 C19.6 15.8 16 16.4 16 18.8" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/><circle cx="16" cy="22.8" r="1.7" fill="${INK}"/></svg>`,
  sound_on: `<svg viewBox="0 0 32 32"><path d="M5 12 H11 L19 6 V26 L11 20 H5 Z" fill="#f59e0b" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M23 11 Q27 16 23 21" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><path d="M26 8 Q31 16 26 24" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/></svg>`,
  sound_off: `<svg viewBox="0 0 32 32"><path d="M5 12 H11 L19 6 V26 L11 20 H5 Z" fill="#cbd5e1" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><line x1="22" y1="12" x2="29" y2="20" stroke="#dc2626" stroke-width="2.8" stroke-linecap="round"/><line x1="29" y1="12" x2="22" y2="20" stroke="#dc2626" stroke-width="2.8" stroke-linecap="round"/></svg>`,
  close: `<svg viewBox="0 0 32 32"><line x1="8" y1="8" x2="24" y2="24" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><line x1="24" y1="8" x2="8" y2="24" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/></svg>`
};

export function icon(name, cls = '') {
  if (PNG_ICONS.has(name)) {
    return `<span class="game-icon ${cls}" aria-hidden="true"><img src="${ASSETS.icon(name)}" alt="" draggable="false" /></span>`;
  }
  const svg = SVG_FALLBACKS[name] || SVG_FALLBACKS.help;
  return `<span class="game-icon ${cls}" aria-hidden="true">${svg}</span>`;
}