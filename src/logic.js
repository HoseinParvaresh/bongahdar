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

export function getEngineTestCost(staff) {
  return staff?.diagScanner ? 0 : BASE_ENGINE_TEST_COST;
}

export function getTeaCost(staff) {
  return staff?.teaBoy ? STAFF_TEA_COST : BASE_TEA_COST;
}

export function computeInspectCost(baseCost, staff) {
  const base = Number(baseCost) || 0;
  return staff?.expert ? Math.max(1, Math.round(base * 0.5)) : base;
}

export function computeWashCost(baseCost, staff) {
  let mult = 1;
  if (staff?.mechanic) mult *= 0.7;
  if (staff?.detailer) mult *= 0.5;
  return Math.max(1, Math.round((Number(baseCost) || 0) * mult));
}

export function computeDailyRent(baseRent, staff) {
  const base = Number(baseRent) || 0;
  return staff?.accountant ? Math.max(1, Math.round(base * 0.75)) : base;
}

export function computeLoanRepay(baseRepay, discountedRepay, staff) {
  return staff?.accountant ? discountedRepay : baseRepay;
}

export function pickNonRepeating(list, lastText = '') {
  if (!Array.isArray(list) || list.length === 0) return '';
  if (list.length === 1) return list[0];
  const filtered = list.filter((item) => item !== lastText);
  const pool = filtered.length > 0 ? filtered : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getCustomerSpriteKey(custOrVariant) {
  if (!custOrVariant) return '';
  return String(
    custOrVariant.spriteId
    || custOrVariant.fileNamePrefix
    || custOrVariant.id
    || custOrVariant.archetypeId
    || ''
  ).trim();
}

export function filterNonRepeatingCustomers(candidates, previousKey) {
  if (!Array.isArray(candidates) || candidates.length === 0) return [];
  const prev = String(previousKey || '').trim();
  if (!prev || candidates.length === 1) return candidates;
  const filtered = candidates.filter((entry) => {
    const key = getCustomerSpriteKey(entry?.variant || entry);
    return key !== prev;
  });
  return filtered.length > 0 ? filtered : candidates;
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

export function calculateGarageEstProfit(car) {
  if (!car) return 0;
  const totalCost = (Number(car.paidPrice) || 0) + (Number(car.spentUpgrades) || 0);
  return Math.round((Number(car.realValue) || 0) - totalCost);
}

export function evaluateAchievement(ach, s) {
  if (!ach || !s) return { current: 0, target: 1, unlocked: false, pct: 0 };
  const target = Math.max(1, Number(ach.target) || 1);
  let current = 0;

  switch (ach.metric) {
    case 'totalBuys':
      current = s.stats?.totalBuys || 0;
      break;
    case 'totalSells':
      current = s.stats?.totalSells || 0;
      break;
    case 'totalProfit':
      current = Math.max(0, s.stats?.totalProfit || 0);
      break;
    case 'bestDealProfit':
      current = Math.max(0, s.stats?.bestDealProfit || 0);
      break;
    case 'cash':
      current = Math.max(0, s.cash || 0);
      break;
    case 'liarsCaught':
      current = s.stats?.liarsCaught || 0;
      break;
    case 'reputation':
      current = s.reputation || 0;
      break;
    case 'shirazReached':
      current = s.cityId === 'shiraz' || s.cityId === 'isfahan' || s.cityId === 'tehran' ? 1 : 0;
      break;
    default:
      current = 0;
  }

  const unlocked = current >= target;
  const pct = Math.max(0, Math.min(100, Math.round((current / target) * 100)));
  return { current, target, unlocked, pct };
}

export const CHARACTER_FLAGS = [
  'elder',
  'dealer',
  'youth',
  'driver',
  'urgent',
  'lady',
  'stylish',
  'auntie',
  'vip',
  'ladyvip'
];

export const CHARACTER_MOODS = ['neutral', 'happy', 'angry', 'shocked'];

const PERSIAN_NAME_MAP = {
  ali: 'علی',
  hossein: 'حسین',
  hosein: 'حسین',
  hojat: 'حجت',
  hasan: 'حسن',
  reza: 'رضا',
  mohammad: 'محمد',
  mehdi: 'مهدی',
  amir: 'امیر',
  saeed: 'سعید',
  hamid: 'حمید',
  majid: 'مجید',
  vahid: 'وحید',
  omid: 'امید',
  navid: 'نوید',
  milad: 'میلاد',
  pouya: 'پویا',
  parsa: 'پارسا',
  arash: 'آرش',
  arman: 'آرمان',
  sasan: 'ساسان',
  nima: 'نیما',
  sina: 'سینا',
  erfan: 'عرفان',
  kian: 'کیان',
  karim: 'کریم',
  heydar: 'حیدر',
  khalil: 'خلیل',
  abbas: 'عباس',
  naser: 'ناصر',
  farhad: 'فرهاد',
  behzad: 'بهزاد',
  shahram: 'شهرام',
  kamran: 'کامران',
  dariush: 'داریوش',
  kambiz: 'کامبیز',
  behrooz: 'بهروز',
  bijan: 'بیژن',
  asghar: 'اصغر',
  akbar: 'اکبر',
  ghasem: 'قاسم',
  kazem: 'کاظم',
  babak: 'بابک',
  jaber: 'جابر',
  jasem: 'جاسم',
  javad: 'جواد',
  mohsen: 'محسن',
  masoud: 'مسعود',
  mansour: 'منصور',
  mortaza: 'مرتضی',
  morteza: 'مرتضی',
  mostafa: 'مصطفی',
  sadegh: 'صادق',
  ebrahim: 'ابراهیم',
  esmaeil: 'اسماعیل',
  yousef: 'یوسف',
  sara: 'سارا',
  maryam: 'مریم',
  zahra: 'زهرا',
  fatemeh: 'فاطمه',
  mahsa: 'مهسا',
  nazanin: 'نازنین',
  mina: 'مینا',
  neda: 'ندا',
  shiva: 'شیوا',
  leila: 'لیلا',
  leyla: 'لیلا',
  niloufar: 'نیلوفر',
  niloofar: 'نیلوفر',
  nilufar: 'نیلوفر',
  ashraf: 'اشرف',
  mitra: 'میترا',
  parisa: 'پریسا',
  elham: 'الهام',
  negah: 'نگاه',
  negar: 'نگار',
  narges: 'نرگس',
  samira: 'سمیرا',
  sahra: 'صحرا',
  sahar: 'سحر',
  shirin: 'شیرین',
  setareh: 'ستاره',
  tara: 'تارا',
  dorsa: 'درسا',
  hana: 'حنا',
  yasamin: 'یاسمین',
  yasaman: 'یاسمن',
  mahshid: 'مهشید',
  fariba: 'فریبا',
  parvin: 'پروین',
  mahin: 'مهین',
  zohreh: 'زهره',
  azadeh: 'آزاده',
  arezo: 'آرزو',
  arezoo: 'آرزو',
  roya: 'رویا',
  sanaz: 'ساناز',
  tina: 'تینا',
  bahar: 'بهار',
  darya: 'دریا',
  melika: 'ملیکا',
  mobina: 'مبینا',
  kimia: 'کیمیا',
  atena: 'آتنا',
  ghazal: 'غزل',
  farnaz: 'فرناز',
  golnaz: 'گلناز',
  soheila: 'سهیلا',
  nasrin: 'نسرین',
  simin: 'سیمین',
  marjan: 'مرجان'
};

export function transliteratePersianName(rawName) {
  const key = String(rawName || '').trim().toLowerCase();
  if (!key) return '';
  return PERSIAN_NAME_MAP[key] || rawName;
}

export function parseCharacterAssetFilename(filename) {
  const base = String(filename || '')
    .split('/')
    .pop()
    .replace(/\.(png|webp|jpg|jpeg)$/i, '');
  const parts = base.split('_');
  if (parts.length !== 3) return null;
  const [rawName, moodRaw, flagRaw] = parts;
  const mood = moodRaw.toLowerCase();
  const flag = flagRaw.toLowerCase();
  if (!rawName || !CHARACTER_MOODS.includes(mood) || !CHARACTER_FLAGS.includes(flag)) {
    return null;
  }
  return {
    rawName: rawName.toLowerCase(),
    persianName: transliteratePersianName(rawName),
    mood,
    flag
  };
}

export function getAlbumEntryKey(carOrModel) {
  if (!carOrModel) return '';
  const modelId = carOrModel.modelId || carOrModel.id || '';
  const colorName = carOrModel.colorName || 'پیش‌فرض';
  return `${modelId}::${colorName}`;
}

export function recordCarInAlbum(album, car, action = 'buy') {
  if (!car) return album && typeof album === 'object' ? album : {};
  const next = album && typeof album === 'object' ? { ...album } : {};
  const key = getAlbumEntryKey(car);
  if (!key) return next;
  const prev = next[key] || {
    modelId: car.modelId || car.id,
    colorName: car.colorName || 'پیش‌فرض',
    bought: 0,
    sold: 0
  };
  next[key] = {
    ...prev,
    bought: prev.bought + (action === 'buy' ? 1 : 0),
    sold: prev.sold + (action === 'sell' ? 1 : 0)
  };
  return next;
}

export function getClaimableAchievements(achievements, s) {
  if (!Array.isArray(achievements) || !s) return [];
  const claimed = Array.isArray(s.claimedAchievements) ? s.claimedAchievements : [];
  return achievements.filter((ach) => !claimed.includes(ach.id) && evaluateAchievement(ach, s).unlocked);
}

export function applyStorePurchaseToState(s, product, storeId = 'store', orderId = '') {
  if (!s || !product) {
    return { ok: false, reason: 'اطلاعات بسته نامعتبر است.' };
  }
  if (!s.billing || typeof s.billing !== 'object') {
    s.billing = { starterPackPurchased: false, purchasedOneTime: [], purchaseHistory: [] };
  }
  if (!Array.isArray(s.billing.purchasedOneTime)) {
    s.billing.purchasedOneTime = s.billing.starterPackPurchased ? ['starter_pack'] : [];
  }
  if (product.oneTime && s.billing.purchasedOneTime.includes(product.id)) {
    return { ok: false, reason: `بسته «${product.title}» قبلاً روی این بنگاه فعال شده است.` };
  }

  const normalizedStore = String(storeId || 'store').trim() || 'store';
  const cashAdded = Math.max(0, Math.round(Number(product.cashReward) || 0));
  s.cash = (Number(s.cash) || 0) + cashAdded;

  const staffToGrant = [];
  if (product.grantStaff) staffToGrant.push(product.grantStaff);
  if (Array.isArray(product.grantStaffList)) staffToGrant.push(...product.grantStaffList);

  const staffGranted = [];
  if (staffToGrant.length > 0) {
    if (!s.staff || typeof s.staff !== 'object') s.staff = {};
    for (const staffId of staffToGrant) {
      if (staffId && !s.staff[staffId]) {
        s.staff[staffId] = true;
        staffGranted.push(staffId);
      }
    }
  }

  let repAdded = 0;
  if (product.reputationDelta) {
    const prevRep = Number(s.reputation) || 50;
    const nextRep = Math.max(0, Math.min(100, prevRep + Number(product.reputationDelta)));
    repAdded = nextRep - prevRep;
    s.reputation = nextRep;
  }

  if (product.oneTime) {
    s.billing.purchasedOneTime.push(product.id);
    if (product.id === 'starter_pack') {
      s.billing.starterPackPurchased = true;
    }
  }
  if (!Array.isArray(s.billing.purchaseHistory)) s.billing.purchaseHistory = [];
  s.billing.purchaseHistory.unshift({
    id: orderId || `${normalizedStore}_${Date.now()}`,
    productId: product.id,
    title: product.title,
    storeId: normalizedStore,
    cashAdded,
    at: Date.now()
  });
  s.billing.purchaseHistory = s.billing.purchaseHistory.slice(0, 20);

  return {
    ok: true,
    storeId: normalizedStore,
    cashAdded,
    staffGranted: staffGranted[0] || null,
    staffGrantedList: staffGranted,
    repAdded
  };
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
  normalized.staff = {
    teaBoy: false,
    expert: false,
    mechanic: false,
    detailer: false,
    diagScanner: false,
    advertiser: false,
    accountant: false,
    ...(normalized.staff && typeof normalized.staff === 'object' ? normalized.staff : {})
  };
  const rawBilling = normalized.billing && typeof normalized.billing === 'object' ? normalized.billing : {};
  const purchasedOneTime = Array.isArray(rawBilling.purchasedOneTime)
    ? [...new Set(rawBilling.purchasedOneTime)]
    : (rawBilling.starterPackPurchased ? ['starter_pack'] : []);
  normalized.billing = {
    starterPackPurchased: !!rawBilling.starterPackPurchased || purchasedOneTime.includes('starter_pack'),
    purchasedOneTime,
    purchaseHistory: Array.isArray(rawBilling.purchaseHistory) ? rawBilling.purchaseHistory : []
  };
  if (typeof normalized.hasStarted !== 'boolean') {
    normalized.hasStarted = !!normalized.shopName;
  }
  normalized.shopName = normalized.shopName
    ? sanitizeShopName(normalized.shopName)
    : '';
  delete normalized.adInspectsUsedToday;
  delete normalized.specialOrder;
  if (!Array.isArray(normalized.claimedAchievements)) {
    normalized.claimedAchievements = [];
  }
  let album = normalized.album && typeof normalized.album === 'object' && !Array.isArray(normalized.album)
    ? { ...normalized.album }
    : {};
  for (const car of normalized.garage) {
    const key = getAlbumEntryKey(car);
    if (key && !album[key]) {
      album = recordCarInAlbum(album, car, 'buy');
    }
  }
  normalized.album = album;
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
  if (typeof normalized.lastCustomerKey !== 'string') {
    normalized.lastCustomerKey = getCustomerSpriteKey(normalized.currentCustomer);
  }
  return normalized;
}

