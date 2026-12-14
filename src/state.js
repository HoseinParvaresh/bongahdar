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
import {
  sanitizeShopName,
  normalizeLoadedState,
  formatFaInt,
  formatPrice,
  formatCompactPrice,
  getEngineTestCost as logicGetEngineTestCost,
  getTeaCost,
  pickNonRepeating
} from './logic.js';
import { generateCharacterAppearance } from './characterRenderer.js';

export const faNum = formatFaInt;
export const faMillion = formatPrice;
export const faCompactPrice = formatCompactPrice;
export const pickDialogue = pickNonRepeating;
export const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
export const randFloat = (min, max) => Math.random() * (max - min) + min;
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

// نمایش کوتاه مدل ماشین: 1398 -> ۹۸ | 1400 -> ۴۰۰ | 1401 -> ۴۰۱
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
  const name = sanitizeShopName(s.shopName, 'اعتماد');
  const cfg = getShopConfig(s);
  return `${cfg.tierTitle} ${name}`;
}

export function getGarageCapacity(s = state) {
  const cfg = GARAGE_LEVELS.find((g) => g.level === s.garageLevel) || GARAGE_LEVELS[0];
  return cfg.capacity;
}

export function getDailyRent(s = state) {
  const base = s.day <= 3 ? 15 : (s.day <= 6 ? 20 : 25);
  return base + getShopConfig(s).extraRent;
}

export function getEngineTestCost() {
  return logicGetEngineTestCost();
}

export function getCalmTeaCost(s = state) {
  return getTeaCost(s?.staff);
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
  let unlocked = CAR_MODELS.filter((m) => m.tier <= s.shopLevel);
  if (!unlocked.length) unlocked = [CAR_MODELS[0]];

  let eligible = unlocked;
  if (maxTargetPrice !== null) {
    const affordable = unlocked.filter((m) => m.basePrice * 0.85 <= maxTargetPrice);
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
  } else if (!s.hadBuyerToday && slotsLeft <= 2) {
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

  const appearance = generateCharacterAppearance(archetype.id);
  const isFemale = appearance.gender === 'female';
  const namePool = isFemale ? (archetype.femaleNames || archetype.maleNames) : archetype.maleNames;
  const name = pick(namePool);
  const archetypeTitle = isFemale
    ? (archetype.femaleTitle || archetype.title)
    : (archetype.maleTitle || archetype.title);

  const patienceBonus = s.staff.teaBoy ? 1.2 : 1.0;
  const repPatienceAdd = s.reputation >= 70 ? 6 : (s.reputation <= 30 ? -6 : 0);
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
    if (initialOffer <= secretLimit + 10) {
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
    archetypeTitle,
    gender: appearance.gender,
    appearance,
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
  if (cust.leftAngry || cust.patience <= 0) return 'angry';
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
    tutorialDone: false,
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
  } catch (_) { }
}

export function initState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const normalized = normalizeLoadedState(parsed);
      if (normalized) {
        if (normalized.currentCustomer && !normalized.currentCustomer.appearance) {
          const app = generateCharacterAppearance(normalized.currentCustomer.archetypeId || 'elder');
          normalized.currentCustomer.appearance = app;
          normalized.currentCustomer.gender = app.gender;
        }
        state = normalized;
        return state;
      }
    }
  } catch (_) { }
  state = createFreshState();
  saveState();
  return state;
}

export function resetState() {
  state = createFreshState();
  saveState();
  return state;
}