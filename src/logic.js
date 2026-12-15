export const BASE_ENGINE_TEST_COST = 1;
export const BASE_TEA_COST = 3;
export const STAFF_TEA_COST = 1;

const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

export function sanitizeShopName(raw, fallback = 'اعتماد') {
  const cleaned = String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 18);
  return cleaned || fallback;
}

export function formatFaInt(n) {
  return Math.round(Number(n) || 0).toLocaleString('fa-IR');
}

export function formatPrice(amountInMillions) {
  const raw = Number(amountInMillions) || 0;
  const sign = raw < 0 ? '-' : '';
  const abs = Math.abs(raw);

  if (abs >= 1000) {
    const billions = Math.round((abs / 1000) * 100) / 100;
    const formatted = billions.toLocaleString('fa-IR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
    return `${sign}${formatted} میلیارد`;
  }

  return `${sign}${Math.round(abs).toLocaleString('fa-IR')} میلیون`;
}

export function formatCompactPrice(amountInMillions) {
  const raw = Number(amountInMillions) || 0;
  const sign = raw < 0 ? '-' : '';
  const abs = Math.abs(raw);

  if (abs >= 1000) {
    const billions = Math.round((abs / 1000) * 100) / 100;
    const formatted = billions.toLocaleString('fa-IR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
    return `${sign}${formatted} میلیارد`;
  }

  return `${sign}${Math.round(abs).toLocaleString('fa-IR')} م`;
}

export function getEngineTestCost() {
  return BASE_ENGINE_TEST_COST;
}

export function getTeaCost(staff) {
  return staff?.teaBoy ? STAFF_TEA_COST : BASE_TEA_COST;
}

export function pickNonRepeating(list, lastText = '') {
  if (!Array.isArray(list) || list.length === 0) return '';
  if (list.length === 1) return list[0];
  const filtered = list.filter((item) => item !== lastText);
  const pool = filtered.length > 0 ? filtered : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getSliderRiskMode(customerType) {
  return customerType === 'buy' ? 'high-risky' : 'low-risky';
}

export function computeLoanInterest(loanRepay, loanAmount) {
  return Math.max(0, Math.round((Number(loanRepay) || 0) - (Number(loanAmount) || 0)));
}

export function getCityById(cities, cityId) {
  if (!Array.isArray(cities) || cities.length === 0) return null;
  return cities.find((c) => c.id === cityId && !c.comingSoon) || cities.find((c) => !c.comingSoon) || cities[0];
}

export function getNextCityConfig(cities, currentCityId) {
  if (!Array.isArray(cities) || cities.length === 0) return null;
  const idx = cities.findIndex((c) => c.id === currentCityId);
  if (idx === -1 || idx + 1 >= cities.length) return null;
  return cities[idx + 1];
}

export function canRelocateToNextCity(cities, s) {
  const current = getCityById(cities, s?.cityId);
  const next = getNextCityConfig(cities, current?.id);
  if (!current || !next) {
    return { available: false, ready: false, reason: 'به بالاترین شهر فعلی رسیده‌اید.' };
  }
  if (next.comingSoon) {
    return { available: false, ready: false, comingSoon: true, nextCity: next, reason: `شهر ${next.name} در آپدیت بعدی اضافه می‌شود!` };
  }
  const maxLv = current.neighborhoods.length;
  if ((s?.shopLevel || 1) < maxLv) {
    const lastHood = current.neighborhoods[maxLv - 1];
    return {
      available: true,
      ready: false,
      nextCity: next,
      reason: `ابتدا در ${current.name} به محله «${lastHood.name}» (سطح ${formatFaInt(maxLv)}) برس.`
    };
  }
  if ((s?.cash || 0) < next.relocationCost) {
    return {
      available: true,
      ready: false,
      nextCity: next,
      reason: `برای انتقال به ${next.name} به ${formatPrice(next.relocationCost)} سرمایه نیاز داری.`
    };
  }
  return { available: true, ready: true, nextCity: next, reason: '' };
}

export function normalizeLoadedState(parsed) {
  if (!parsed || typeof parsed.cash !== 'number' || !Array.isArray(parsed.garage)) {
    return null;
  }
  const normalized = { ...parsed };
  if (!normalized.cityId || typeof normalized.cityId !== 'string') {
    normalized.cityId = 'bushehr';
  }
  if (!normalized.audio) {
    normalized.audio = { muted: false, bgmVolume: 0.35, sfxVolume: 0.8 };
  }
  if (!normalized.staff) {
    normalized.staff = { teaBoy: false, expert: false, mechanic: false };
  }
  if (typeof normalized.hasStarted !== 'boolean') {
    normalized.hasStarted = !!normalized.shopName;
  }
  normalized.shopName = normalized.shopName
    ? sanitizeShopName(normalized.shopName)
    : '';
  delete normalized.adInspectsUsedToday;
  delete normalized.specialOrder;
  delete normalized.claimedAchievements;
  if (!normalized.stats) {
    normalized.stats = {};
  }
  if (typeof normalized.stats.liarsCaught !== 'number') normalized.stats.liarsCaught = 0;
  if (typeof normalized.tutorialDone !== 'boolean') {
    const alreadyPlayed =
      (normalized.day || 1) > 1 ||
      ((normalized.stats.totalBuys || 0) > 0 || (normalized.stats.totalSells || 0) > 0);
    normalized.tutorialDone = !!alreadyPlayed;
  }
  return normalized;
}
