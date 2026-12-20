import {
  CITIES,
  GARAGE_LEVELS,
  STAFF_UPGRADES,
  ACHIEVEMENTS,
  MARKET_NEWS,
  LOAN_AMOUNT
} from './data.js';
import {
  computeLoanInterest,
  canRelocateToNextCity,
  evaluateAchievement,
  recordCarInAlbum,
  applyStorePurchaseToState
} from './logic.js';
import { getStoreProduct, getStoreInfo, launchStorePurchase } from './billing.js';
import { AudioFX } from './audio.js';
import {
  state,
  saveState,
  faNum,
  faMillion,
  pickDialogue,
  randInt,
  randFloat,
  pick,
  clamp,
  getCityConfig,
  getNextNeighborhoodConfig,
  getCityDialogues,
  getCustomerCar,
  getEngineTestCost,
  getCalmTeaCost,
  getInspectCost,
  getWashCost,
  getRepairCost,
  getDailyRent,
  getEffectiveLoanRepay,
  recalcCarValues,
  spawnCustomer
} from './state.js';

let hooks = {
  changeCash: () => { },
  showToast: () => { },
  spawnSparkles: () => { },
  triggerShake: () => { },
  openContractModal: () => { },
  openDayEndModal: () => { },
  openNewspaperModal: () => { },
  renderAll: () => { },
  renderDesk: () => { },
  renderGarage: () => { },
  renderShop: () => { },
  renderCollection: () => { },
  renderStore: () => { },
  renderHUD: () => { }
};

export function registerGameHooks(h) {
  hooks = { ...hooks, ...h };
}

export function testEngine() {
  const cust = state.currentCustomer;
  if (!cust || cust.type !== 'sell' || cust.leftAngry) return;
  const car = cust.carData;
  if (car.engineTested) return;

  const cost = getEngineTestCost(state);
  if (cost > 0 && state.cash < cost) {
    hooks.showToast('موجودی نقد برای تست استارت کافی نیست!');
    return;
  }

  if (cost > 0) {
    hooks.changeCash(-cost);
    state.dayLog.extraSpent += cost;
    state.stats.totalProfit -= cost;
  }

  car.engineTested = true;
  const hasMechIssue = car.defects.some((d) => d.engineClue);

  AudioFX.playEngineSound(car.modelId, hasMechIssue);
  if (hasMechIssue) {
    hooks.showToast('صدای موتور ریپ می‌زنه و تق‌تق می‌کنه! مشکوک به عیب فنی!');
  } else {
    hooks.showToast('موتور نرم و بی‌صدا استارت خورد!');
  }

  saveState();
  hooks.renderDesk();
}

export function inspectCurrentCar() {
  const cust = state.currentCustomer;
  if (!cust || cust.type !== 'sell' || cust.leftAngry) return;
  const car = cust.carData;
  if (car.inspected) return;

  const cost = getInspectCost(state);
  if (state.cash < cost) {
    hooks.showToast('موجودی نقد برای کارشناسی کافی نیست!');
    return;
  }

  hooks.changeCash(-cost);
  state.dayLog.extraSpent += cost;
  state.stats.totalProfit -= cost;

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
}

export function confrontSeller() {
  const cust = state.currentCustomer;
  if (!cust || cust.type !== 'sell' || !cust.lied || cust.confronted || cust.leftAngry) return;
  const car = cust.carData;
  if (!car.inspected) return;

  const dialogues = getCityDialogues(cust.archetypeId, state);
  cust.confronted = true;
  cust.forcedMood = 'shocked';
  cust.dialogue = pickDialogue(dialogues.caught, cust.dialogue);

  const hasScanner = !!state.staff?.diagScanner;
  const limitMult = hasScanner ? 0.80 : 0.88;
  const offerMult = hasScanner ? 0.72 : 0.80;
  const repGain = hasScanner ? 3 : 2;

  cust.secretLimit = Math.max(70, Math.min(Math.round(car.realValue * 0.96), Math.round(cust.secretLimit * limitMult)));
  const droppedOffer = Math.max(cust.secretLimit + 6, Math.round(cust.currentOffer * offerMult));
  cust.currentOffer = Math.min(cust.currentOffer - 5, droppedOffer);

  cust.sliderMax = cust.currentOffer;
  cust.sliderMin = Math.max(50, Math.round(cust.currentOffer * 0.55));
  cust.playerOffer = clamp(Math.round(cust.currentOffer * 0.88), cust.sliderMin, cust.sliderMax);

  state.reputation = clamp(state.reputation + repGain, 0, 100);
  state.stats.liarsCaught = (state.stats.liarsCaught || 0) + 1;

  AudioFX.playSFX('stamp');
  AudioFX.playVoice(cust, 'caught', cust.dialogue);
  hooks.showToast(`مچشو گرفتی! قیمتش شکست و ${faNum(repGain)} امتیاز اعتبار گرفتی!`);
  saveState();
  hooks.renderHUD();
  hooks.renderDesk(true);
}

export function submitOffer() {
  const cust = state.currentCustomer;
  if (!cust || cust.leftAngry) return;
  const car = getCustomerCar(cust);
  if (!car) return;

  const dialogues = getCityDialogues(cust.archetypeId, state);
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
      cust.dialogue = pickDialogue(dialogues.accept, cust.dialogue);
      AudioFX.playVoice(cust, 'accept', cust.dialogue);
      completeDeal(offer);
      return;
    }

    const gapRatio = (cust.secretLimit - offer) / Math.max(90, car.realValue);
    const loss = gapRatio > 0.25 ? randInt(38, 46) : (gapRatio > 0.12 ? randInt(20, 28) : randInt(10, 16));
    cust.patience = Math.max(0, cust.patience - loss);

    if (cust.patience <= 0) {
      handleWalkout(cust, dialogues);
      return;
    }

    const target = Math.max(cust.secretLimit, offer);
    const step = Math.max(1, Math.round((cust.currentOffer - target) * randFloat(0.26, 0.46)));
    cust.currentOffer = Math.max(target, cust.currentOffer - step);

    if (cust.currentOffer <= offer) {
      cust.dialogue = pickDialogue(dialogues.accept, cust.dialogue);
      AudioFX.playVoice(cust, 'accept', cust.dialogue);
      completeDeal(offer);
      return;
    }

    cust.sliderMax = cust.currentOffer;
    cust.playerOffer = clamp(offer, cust.sliderMin, cust.sliderMax);
    const voiceMood = pickCounterDialogue(cust, dialogues, gapRatio);
    saveState();
    hooks.renderDesk();
    AudioFX.playVoice(cust, voiceMood, cust.dialogue);
    if (loss >= 20) hooks.triggerShake();
  } else {
    if (offer <= cust.secretLimit) {
      cust.dialogue = pickDialogue(dialogues.accept, cust.dialogue);
      AudioFX.playVoice(cust, 'accept', cust.dialogue);
      completeDeal(offer);
      return;
    }

    const gapRatio = (offer - cust.secretLimit) / Math.max(90, car.realValue);
    const loss = gapRatio > 0.25 ? randInt(38, 46) : (gapRatio > 0.12 ? randInt(20, 28) : randInt(10, 16));
    cust.patience = Math.max(0, cust.patience - loss);

    if (cust.patience <= 0) {
      handleWalkout(cust, dialogues);
      return;
    }

    const target = Math.min(cust.secretLimit, offer);
    const step = Math.max(1, Math.round((target - cust.currentOffer) * randFloat(0.26, 0.46)));
    cust.currentOffer = Math.min(target, cust.currentOffer + step);

    if (cust.currentOffer >= offer) {
      cust.dialogue = pickDialogue(dialogues.accept, cust.dialogue);
      AudioFX.playVoice(cust, 'accept', cust.dialogue);
      completeDeal(offer);
      return;
    }

    cust.sliderMin = cust.currentOffer;
    cust.playerOffer = clamp(offer, cust.sliderMin, cust.sliderMax);
    const voiceMood = pickCounterDialogue(cust, dialogues, gapRatio);
    saveState();
    hooks.renderDesk();
    AudioFX.playVoice(cust, voiceMood, cust.dialogue);
    if (loss >= 20) hooks.triggerShake();
  }
}

function pickCounterDialogue(cust, dialogues, gapRatio) {
  const pct = (cust.patience / cust.maxPatience) * 100;
  if (gapRatio > 0.25) {
    cust.dialogue = pickDialogue(dialogues.insult, cust.dialogue);
    return 'insult';
  }
  if (pct < 38) {
    cust.dialogue = pickDialogue(dialogues.counterAnnoyed, cust.dialogue);
    return 'counterAnnoyed';
  }
  cust.dialogue = pickDialogue(dialogues.counterCalm, cust.dialogue);
  return 'counterCalm';
}

function handleWalkout(cust, dialogues) {
  cust.leftAngry = true;
  cust.dialogue = pickDialogue(dialogues.leave, cust.dialogue);
  state.stats.walkouts += 1;
  state.reputation = clamp(state.reputation - 2, 0, 100);
  AudioFX.playSFX('walkout');
  AudioFX.playVoice(cust, 'leave', cust.dialogue);
  saveState();
  hooks.renderHUD();
  hooks.renderDesk();
}

export function calmWithTea() {
  const cust = state.currentCustomer;
  if (!cust || !cust.leftAngry || cust.calmedWithTea) return;
  const cost = getCalmTeaCost(state);
  if (state.cash < cost) {
    hooks.showToast(`برای پذیرایی چایی به ${faMillion(cost)} نیاز داری!`);
    return;
  }

  hooks.changeCash(-cost);
  state.dayLog.extraSpent += cost;
  state.stats.totalProfit -= cost;

  const dialogues = getCityDialogues(cust.archetypeId, state);
  cust.calmedWithTea = true;
  cust.leftAngry = false;
  cust.patience = Math.min(cust.maxPatience, 42);
  cust.dialogue = dialogues?.teaCalmed
    ? pickDialogue(dialogues.teaCalmed, cust.dialogue)
    : 'دستت درد نکنه بابت این چایی داغ، یکم آروم شدم. بگو ببینم چند می‌گی؟';

  AudioFX.playSFX('tea');
  AudioFX.playVoice(cust, 'tea', cust.dialogue);
  hooks.showToast('مشتری با چایی تازه‌دم آرام شد!');
  saveState();
  hooks.renderDesk();
}

export function acceptCurrentOffer() {
  const cust = state.currentCustomer;
  if (!cust || cust.leftAngry) return;
  if (cust.type === 'sell' && cust.currentOffer > state.cash) {
    hooks.showToast('پول نقد کافی برای قبول این قیمت نداری!');
    return;
  }
  const dialogues = getCityDialogues(cust.archetypeId, state);
  cust.dialogue = pickDialogue(dialogues.accept, cust.dialogue);
  AudioFX.playVoice(cust, 'accept', cust.dialogue);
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
    state.album = recordCarInAlbum(state.album, car, 'buy');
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
    state.album = recordCarInAlbum(state.album, car, 'sell');
    hooks.changeCash(finalPrice);
    state.dayLog.sells += 1;
    state.dayLog.sellEarned += finalPrice;
    state.stats.totalSells += 1;
    state.stats.totalProfit += profit;
    if (profit > state.stats.bestDealProfit) state.stats.bestDealProfit = profit;

    let repDelta = 0;
    if (car.defects.length === 0 && car.washed) repDelta = 5;
    else if (car.defects.length === 0) repDelta = 2;
    else if (['elder', 'vip', 'ladyvip', 'lady', 'auntie'].includes(cust.archetypeId)) repDelta = -4;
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
  hooks.renderCollection();
  hooks.openContractModal(dealSummary);
}

export function advanceToNextCustomer() {
  state.customerIndex += 1;
  if (state.customerIndex >= state.customersPerDay) {
    openEndOfDay();
  } else {
    state.currentCustomer = spawnCustomer(state);
    AudioFX.playSFX('bell');
    AudioFX.playVoice(state.currentCustomer, 'greet', state.currentCustomer.dialogue);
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
  const isNowMint = car.washed && car.defects.length === 0;
  const mintBoost = isNowMint && !cust._mintBoosted && ['vip', 'ladyvip', 'youth', 'stylish'].includes(cust.archetypeId) ? 1.08 : 1;
  if (ratio > 1.01 || mintBoost > 1) {
    const mult = ratio * mintBoost;
    cust.secretLimit = Math.round(cust.secretLimit * mult);
    cust.currentOffer = Math.round(cust.currentOffer * mult);
    cust.sliderMin = cust.currentOffer;
    cust.sliderMax = Math.round(Math.max(cust.currentOffer * 1.6, car.realValue * 1.55));
    cust.playerOffer = clamp(Math.round(cust.playerOffer * mult), cust.sliderMin, cust.sliderMax);
    if (isNowMint && !cust._mintBoosted) {
      cust._mintBoosted = true;
      const dialogues = getCityDialogues(cust.archetypeId, state);
      if (dialogues?.buyExcited) {
        cust.dialogue = pickDialogue(dialogues.buyExcited, cust.dialogue);
      }
    }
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
  const next = getNextNeighborhoodConfig(state);
  const city = getCityConfig(state);
  if (!next) return;
  if (state.cash < next.cost) {
    hooks.showToast('سرمایه کافی برای انتقال به محله جدید نداری!');
    return;
  }
  hooks.changeCash(-next.cost);
  state.shopLevel = next.level;
  state.reputation = clamp(state.reputation + 10, 0, 100);
  AudioFX.playSFX('cash');
  hooks.spawnSparkles();
  hooks.showToast(`تبریک! شعبه جدیدت در محله «${next.name}» ${city.name} افتتاح شد!`);
  saveState();
  hooks.renderAll();
}

export function relocateToNextCity() {
  const check = canRelocateToNextCity(CITIES, state);
  if (!check.ready || !check.nextCity) {
    if (check.reason) hooks.showToast(check.reason);
    return;
  }
  const nextCity = check.nextCity;
  hooks.changeCash(-nextCity.relocationCost);
  state.cityId = nextCity.id;
  state.shopLevel = 1;
  state.reputation = clamp(state.reputation + 15, 0, 100);
  state.garage.forEach((c) => recalcCarValues(c, state));
  // با انتقال به شهر جدید، مشتری فعلی با مشتری محلی همان شهر و محله جایگزین می‌شود
  if (!state.dayEnded) {
    state.currentCustomer = spawnCustomer(state);
  }

  AudioFX.playSFX('cash');
  hooks.spawnSparkles();
  const firstHood = nextCity.neighborhoods[0];
  hooks.showToast(`خوش اومدی به ${nextCity.name}! بنگاهت در محله «${firstHood.name}» باز شد!`);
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
  if (staffId === 'detailer') {
    state.garage.forEach((c) => recalcCarValues(c, state));
    if (state.currentCustomer?.type === 'buy') {
      const car = getCustomerCar(state.currentCustomer);
      if (car) syncActiveBuyerValuation(car);
    }
  }
  if (staffId === 'advertiser' && !state.dayEnded) {
    state.customersPerDay += 1;
  }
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
  if (state.loanDebt <= 0 || state.cash < state.loanDebt) return;
  const amt = state.loanDebt;
  state.loanDebt = 0;
  state.stats.totalProfit -= computeLoanInterest(amt, LOAN_AMOUNT);
  hooks.changeCash(-amt);
  AudioFX.playSFX('cash');
  hooks.showToast('وام اضطراری کاملاً تسویه شد!');
  saveState();
  if (state.dayEnded) hooks.openDayEndModal();
  hooks.renderShop();
}

export function takeEmergencyLoan() {
  if (state.loanDebt > 0) return;
  const repayAmt = getEffectiveLoanRepay(state);
  state.loanDebt = repayAmt;
  hooks.changeCash(LOAN_AMOUNT);
  AudioFX.playSFX('cash');
  hooks.showToast(`وام ${faMillion(LOAN_AMOUNT)} واریز شد!`);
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
  state.album = recordCarInAlbum(state.album, car, 'sell');
  hooks.changeCash(price);
  state.dayLog.sells += 1;
  state.dayLog.sellEarned += price;
  state.stats.totalSells += 1;
  state.stats.totalProfit += profit;
  AudioFX.playSFX('stamp');
  hooks.showToast(`${car.modelName} به قیمت فوری ${faMillion(price)} حراج شد.`);
  saveState();
  hooks.renderGarage();
  hooks.renderCollection();
  hooks.openDayEndModal();
}

export function startNextDay() {
  const rent = getDailyRent(state);
  if (state.cash < rent) return;
  hooks.changeCash(-rent);
  state.stats.totalProfit -= rent;
  state.day += 1;
  state.customersPerDay = randInt(4, 5) + (state.staff?.advertiser ? 1 : 0);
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

export function grantTestCash(amountInMillions) {
  const amt = Math.max(0, Math.round(Number(amountInMillions) || 0));
  if (!amt) return;
  hooks.changeCash(amt);
  AudioFX.playSFX('cash');
  hooks.spawnSparkles();
  hooks.showToast(`حالت تست: ${faMillion(amt)} به سرمایه اضافه شد!`);
  saveState();
  hooks.renderAll();
}

export function grantTestReputation(delta = 20) {
  const prev = state.reputation;
  state.reputation = clamp(state.reputation + delta, 0, 100);
  AudioFX.playSFX('click');
  hooks.showToast(
    state.reputation > prev
      ? `حالت تست: اعتبار بنگاه به ${faNum(state.reputation)} رسید!`
      : 'اعتبار بنگاه در حداکثر (۱۰۰) است!'
  );
  saveState();
  hooks.renderAll();
}

export function claimAchievement(achId) {
  const ach = ACHIEVEMENTS.find((a) => a.id === achId);
  if (!ach) return;
  if (!Array.isArray(state.claimedAchievements)) state.claimedAchievements = [];
  if (state.claimedAchievements.includes(achId)) return;
  const evalRes = evaluateAchievement(ach, state);
  if (!evalRes.unlocked) return;

  state.claimedAchievements.push(achId);
  hooks.changeCash(ach.reward);
  AudioFX.playSFX('cash');
  hooks.spawnSparkles();
  hooks.showToast(`افتخار «${ach.title}» ثبت شد! +${faMillion(ach.reward)} پاداش!`);
  saveState();
  hooks.renderAll();
}

export async function purchaseStoreProduct(productId, storeId = state.billing?.preferredStore || 'bazaar') {
  const product = getStoreProduct(productId);
  const store = getStoreInfo(storeId);
  if (!product) {
    hooks.showToast('بسته مورد نظر پیدا نشد!');
    return { ok: false };
  }
  if (product.oneTime && state.billing?.starterPackPurchased) {
    hooks.showToast('استارترپک قبلاً برای این بنگاه فعال شده است.');
    return { ok: false };
  }

  const billingRes = await launchStorePurchase(store.id, product.id);
  if (!billingRes.ok) {
    hooks.showToast(billingRes.reason || `پرداخت از طریق ${store.name} انجام نشد.`);
    return billingRes;
  }

  const prevCash = state.cash;
  const applied = applyStorePurchaseToState(state, product, store.id, billingRes.orderId);
  if (!applied.ok) {
    hooks.showToast(applied.reason || 'خطا در اعمال بسته خریداری‌شده');
    return applied;
  }

  // Revert direct cash addition and play animated cash delta via hooks.changeCash
  state.cash = prevCash;
  hooks.changeCash(applied.cashAdded);
  AudioFX.playSFX('cash');
  hooks.spawnSparkles();

  const msg = product.id === 'starter_pack'
    ? `استارترپک از ${store.name} فعال شد! +${faMillion(applied.cashAdded)} و پاداش‌های ویژه دریافت شد!`
    : `خرید از ${store.name} با موفقیت انجام شد! +${faMillion(applied.cashAdded)}`;
  hooks.showToast(msg);

  saveState();
  hooks.renderAll();
  return { ok: true, ...applied };
}