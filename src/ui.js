import {
  ASSETS,
  CAR_MODELS,
  CITIES,
  GARAGE_LEVELS,
  STAFF_UPGRADES,
  ACHIEVEMENTS,
  LOAN_AMOUNT,
  LOAN_REPAY,
  TUTORIAL_STEPS
} from './data.js';
import {
  escapeHtml,
  sanitizeShopName,
  getSliderRiskMode,
  canRelocateToNextCity,
  calculateGarageEstProfit,
  evaluateAchievement,
  getClaimableAchievements,
  getAlbumEntryKey
} from './logic.js';
import { AudioFX } from './audio.js';
import { icon } from './icons.js';
import {
  state,
  saveState,
  faNum,
  faMillion,
  faCompactPrice,
  formatCarYear,
  clamp,
  getCityConfig,
  getNeighborhoodConfig,
  getNextNeighborhoodConfig,
  getCityBackground,
  getFullShopTitle,
  getGarageCapacity,
  getDailyRent,
  getEffectiveLoanRepay,
  getEngineTestCost,
  getCalmTeaCost,
  getInspectCost,
  getWashCost,
  getRepairCost,
  getDailyNews,
  getCustomerCar,
  getCustomerMood,
  recalcCarValues
} from './state.js';
import {
  IAP_STORES,
  STORE_PRODUCTS,
  getStoreInfo,
  getStoreProduct,
  detectNativeBillingBridge
} from './billing.js';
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
  relocateToNextCity,
  upgradeGarage,
  hireStaff,
  claimAchievement,
  purchaseStoreProduct,
  openEndOfDay,
  payLoan,
  takeEmergencyLoan,
  quickAuctionCar,
  startNextDay,
  grantTestCash,
  grantTestReputation
} from './bargain.js';

let activeShopTab = 'upgrades';
let activeCollectionTab = 'trophies';

function attachImgFallback(imgEl, expectedPath) {
  if (!imgEl) return;
  imgEl.onerror = () => {
    const box = document.createElement('div');
    box.className = 'missing-asset-box';
    box.textContent = `Missing: ${expectedPath}`;
    imgEl.replaceWith(box);
  };
}

function countUnlockedAlbumModels() {
  const album = state.album && typeof state.album === 'object' ? state.album : {};
  return CAR_MODELS.filter((m) => {
    const entry = album[getAlbumEntryKey(m)];
    return entry && (entry.bought > 0 || entry.sold > 0);
  }).length;
}

export function renderHUD({ activeScene, onSwitchScene, onOpenNews, onOpenSettings }) {
  const hud = document.getElementById('gameHud');
  const shownIdx = Math.min(state.customerIndex + 1, state.customersPerDay);
  const cap = getGarageCapacity(state);
  const city = getCityConfig(state);
  const hood = getNeighborhoodConfig(state);
  const safeShopTitle = escapeHtml(getFullShopTitle(state));
  const claimableCount = getClaimableAchievements(ACHIEVEMENTS, state).length;
  const albumCount = countUnlockedAlbumModels();
  const starterPending = !state.billing?.starterPackPurchased;

  hud.innerHTML = `
    <div class="hud-group hud-left-group">
      <div class="shop-sign-pill" title="${safeShopTitle} (${escapeHtml(city.name)} - ${escapeHtml(hood.name)})">
        ${icon('shop')}
        <span class="shop-sign-text">${safeShopTitle}</span>
        <span class="hud-city-tag">${escapeHtml(city.name)}</span>
      </div>
      <div class="hud-badge hud-day-badge">
        ${icon('calendar')}
        <span>روز ${faNum(state.day)}</span>
        <span style="opacity:0.45">|</span>
        <span>${faNum(shownIdx)}/${faNum(state.customersPerDay)}</span>
      </div>
    </div>

    <div class="hud-group hud-center-group">
      <div class="cash-pill" id="cashBox">
        ${icon('cash', 'lg')}
        <span id="hudCash">${faMillion(state.cash)}</span>
        <button type="button" class="cash-plus-btn" id="btnCashAddStore" title="خرید پول و استارترپک" aria-label="فروشگاه و خرید سرمایه">
          ${icon('plus')}
        </button>
      </div>
      <div class="hud-badge hud-rep-badge" title="اعتبار بنگاه">
        ${icon('star')}
        <span>${faNum(state.reputation)}</span>
      </div>
    </div>

    <div class="hud-group hud-nav-group">
      <button class="hud-nav-btn ${activeScene === 'desk' ? 'active' : ''}" data-scene="desk">
        ${icon('desk')}
        <span class="hud-btn-label">میز</span>
      </button>
      <button class="hud-nav-btn ${activeScene === 'garage' ? 'active' : ''}" data-scene="garage">
        <span class="hud-count-dot">${faNum(state.garage.length)}/${faNum(cap)}</span>
        ${icon('garage')}
        <span class="hud-btn-label">پارکینگ</span>
      </button>
      <button class="hud-nav-btn ${activeScene === 'shop' ? 'active' : ''}" data-scene="shop">
        ${icon('shop')}
        <span class="hud-btn-label">ارتقا</span>
      </button>
      <button class="hud-nav-btn ${activeScene === 'collection' ? 'active' : ''}" data-scene="collection" title="افتخارات و آلبوم ماشین‌ها">
        ${claimableCount > 0
          ? `<span class="hud-alert-dot">${faNum(claimableCount)}</span>`
          : `<span class="hud-count-dot album-dot">${faNum(albumCount)}/${faNum(CAR_MODELS.length)}</span>`}
        ${icon('trophy')}
        <span class="hud-btn-label">افتخارات</span>
      </button>
      <button class="hud-nav-btn hud-store-btn ${activeScene === 'store' ? 'active' : ''}" data-scene="store" title="فروشگاه و استارترپک">
        ${starterPending ? '<span class="hud-count-dot store-offer-dot">ویژه</span>' : ''}
        ${icon('store')}
        <span class="hud-btn-label">فروشگاه</span>
      </button>
      <button class="hud-nav-btn icon-only" id="btnHudNews" title="روزنامه امروز" aria-label="روزنامه امروز">
        ${icon('news')}
      </button>
      <button class="hud-nav-btn icon-only" id="btnHudSettings" title="تنظیمات" aria-label="تنظیمات">
        ${icon('settings')}
      </button>
    </div>
  `;

  hud.querySelectorAll('[data-scene]').forEach((btn) => {
    btn.onclick = () => onSwitchScene(btn.getAttribute('data-scene'));
  });
  const addStoreBtn = document.getElementById('btnCashAddStore');
  if (addStoreBtn) {
    addStoreBtn.onclick = () => onSwitchScene('store');
  }
  document.getElementById('btnHudNews').onclick = onOpenNews;
  document.getElementById('btnHudSettings').onclick = () => {
    AudioFX.playSFX('click');
    if (onOpenSettings) onOpenSettings();
  };
}

export function renderDesk(shockAnimate = false) {
  const container = document.getElementById('scene-desk');
  const cust = state.currentCustomer;
  const bgPath = getCityBackground(state);

  if (!cust) {
    container.innerHTML = `
      <div class="desk-scene" style="background-image:url('${bgPath}'); align-items:center; justify-content:center;">
        <div class="modal-paper" style="text-align:center; max-width:360px; position:relative; z-index:4;">
          <div style="font-size:1.05rem; font-weight:900;">مشتری دیگری در مغازه نیست</div>
          <p style="font-size:0.8rem; font-weight:700; color:var(--ink-muted); margin:0;">
            وقت بستن کرکره و حساب‌کتاب دخل و خرج امروز است.
          </p>
          <button class="gbtn gbtn-teal" id="btnReopenDayEnd">${icon('shutter')} مشاهده دفتر دخل و خرج</button>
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
  const charPath = ASSETS.character(cust.spriteId || cust.archetypeId, mood, cust.spriteFlag || null);
  const shortYear = formatCarYear(car.year);

  let floorBarHtml = '';
  if (isSeller) {
    const engineCost = getEngineTestCost(state);
    const engineCostLabel = engineCost === 0 ? 'رایگان' : faCompactPrice(engineCost);
    const inspectCost = getInspectCost(state);
    const hasMechDefect = car.defects.some((d) => d.engineClue);
    const canConfront = car.inspected && cust.lied && !cust.confronted && !cust.leftAngry;

    const engineBadge = !car.engineTested
      ? `<button class="gbtn gbtn-sm gbtn-wood" id="btnTestEngine" ${(engineCost > 0 && state.cash < engineCost) || cust.leftAngry ? 'disabled' : ''}>${icon('key')} تست استارت (${engineCostLabel})</button>`
      : `<span class="status-badge ${hasMechDefect ? 'warn' : 'ok'}">${icon('key')} ${hasMechDefect ? 'صدای موتور خراب!' : 'موتور نرم روشن شد'}</span>`;

    if (!car.inspected) {
      floorBarHtml = `
        <div class="inspect-tools">
          ${engineBadge}
          <button class="gbtn gbtn-sm gbtn-teal" id="btnInspectPaid" ${state.cash < inspectCost || cust.leftAngry ? 'disabled' : ''}>
            ${icon('inspect')} کارشناسی رنگ و فنی (${faCompactPrice(inspectCost)})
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
    const txt = diff > 0
      ? `+${faMillion(diff)} سود`
      : (diff < 0 ? `-${faMillion(Math.abs(diff))} زیان` : 'سر به سر');
    profitChipHtml = `<span class="profit-chip ${cls}" id="liveProfitChip">${txt}</span>`;
  }

  const offerTooHighForCash = isSeller && cust.playerOffer > state.cash;
  const acceptTooHighForCash = isSeller && cust.currentOffer > state.cash;
  const teaCost = getCalmTeaCost(state);

  container.innerHTML = `
    <div class="desk-scene" style="background-image:url('${bgPath}');">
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
            <div class="speech-bubble">${escapeHtml(cust.dialogue)}</div>
            <img id="deskCharImg" class="char-sprite ${shockAnimate ? 'shock-bounce' : ''}" src="${charPath}" alt="${escapeHtml(cust.name)}" />
            <div class="char-nameplate">
              <div class="nameplate-top">
                <span>${escapeHtml(cust.name)}</span>
                <span class="arch-pill ${cust.archetypeId === 'vip' || cust.archetypeId === 'ladyvip' ? 'vip' : ''}">${escapeHtml(cust.archetypeTitle)}</span>
              </div>
              ${cust.trait ? `
                <div class="trait-row" title="${escapeHtml(cust.trait.hint)}">
                  <span class="trait-chip ${cust.trait.tone || 'info'}">${escapeHtml(cust.trait.label)}</span>
                  <span class="trait-hint">${escapeHtml(cust.trait.hint)}</span>
                </div>
              ` : ''}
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

      <aside class="bargain-console">
        <div class="clipboard-sheet">
          ${cust.leftAngry ? `
            <div class="angry-console-box">
              <div class="angry-console-msg">
                حوصله ${escapeHtml(cust.name)} سر رفت و معامله بهم خورد!
              </div>
              ${!cust.calmedWithTea ? `
                <button class="gbtn gbtn-gold gbtn-sm" id="btnCalmTea" ${state.cash < teaCost ? 'disabled' : ''}>
                  ${icon('tea')} آرام کردن با چایی (${faMillion(teaCost)})
                </button>
              ` : ''}
              <button class="gbtn gbtn-teal gbtn-sm" id="btnNextAfterAngry">مشتری بعدی</button>
            </div>
          ` : `
            <div class="offer-banner">
              <span class="offer-label">${isSeller ? 'قیمت پیشنهادی فروشنده' : 'قیمت پیشنهادی خریدار'}</span>
              <span class="offer-amount">${faMillion(cust.currentOffer)}</span>
            </div>

            <div class="my-offer-box">
              <div class="my-offer-top">
                <span class="my-offer-caption">پیشنهاد تو</span>
                ${profitChipHtml}
              </div>
              <div class="my-offer-num" id="liveOfferVal">${faMillion(cust.playerOffer)}</div>
            </div>

            <div class="gradient-slider-wrap">
              <input
                type="range"
                id="priceSlider"
                aria-label="قیمت پیشنهادی شما"
                class="gradient-slider ${getSliderRiskMode(cust.type) === 'high-risky' ? 'selling' : ''}"
                min="${cust.sliderMin}"
                max="${cust.sliderMax}"
                value="${cust.playerOffer}"
              />
              <div class="slider-bounds">
                <span class="bound-tag ${isSeller ? 'risky' : 'safe'}">${isSeller ? 'ریسک' : 'مطمئن'}</span>
                <span class="bound-tag ${isSeller ? 'safe' : 'risky'}">${isSeller ? 'مطمئن' : 'ریسک'}</span>
              </div>
            </div>

            <div class="hint-warn" id="cashHint" style="display:${offerTooHighForCash ? 'block' : 'none'}">
              موجودی نقدت (${faMillion(state.cash)}) کمتر از این مبلغ است!
            </div>

            <div class="console-actions">
              <button class="gbtn gbtn-teal gbtn-sm" id="btnSubmitOffer" ${offerTooHighForCash ? 'disabled' : ''}>
                ${icon('deal')} ارسال پیشنهاد
              </button>
              <div class="console-row-2">
                <button class="gbtn gbtn-green gbtn-sm" id="btnAcceptOffer" ${acceptTooHighForCash ? 'disabled' : ''}>
                  قبول (${faCompactPrice(cust.currentOffer)})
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

  attachImgFallback(document.getElementById('deskCarImg'), carPath);
  attachImgFallback(document.getElementById('deskCharImg'), charPath);

  const testBtn = document.getElementById('btnTestEngine');
  if (testBtn) testBtn.onclick = testEngine;

  const inspectPaidBtn = document.getElementById('btnInspectPaid');
  if (inspectPaidBtn) inspectPaidBtn.onclick = inspectCurrentCar;

  const confrontBtn = document.getElementById('btnConfront');
  if (confrontBtn) confrontBtn.onclick = confrontSeller;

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
        chip.textContent = diff > 0
          ? `+${faMillion(diff)} سود`
          : (diff < 0 ? `-${faMillion(Math.abs(diff))} زیان` : 'سر به سر');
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

    const repairBtns = repairables.length > 0
      ? repairables.map((d) => {
          const c = getRepairCost(d.repairCost, state);
          return `
            <button class="gbtn gbtn-sm gbtn-wood" data-repair="${car.uid}|${d.id}" ${state.cash < c ? 'disabled' : ''}>
              ${icon('repair')} تعمیر ${d.label.split(' ')[0]} (${faMillion(c)})
            </button>
          `;
        }).join('')
      : `<button class="gbtn gbtn-sm gbtn-wood" disabled>${icon('repair')} ${car.defects.length > 0 ? 'تعمیر (غیرقابل‌رفع)' : 'تعمیر (سالم است)'}</button>`;

    const estProfit = calculateGarageEstProfit(car);
    const estCls = estProfit > 0 ? 'pos' : (estProfit < 0 ? 'neg' : 'zero');
    const estText = estProfit > 0
      ? `سود تخمینی: +${faMillion(estProfit)}`
      : (estProfit < 0 ? `زیان تخمینی: -${faMillion(Math.abs(estProfit))}` : 'سر به سر');

    return `
      <div class="game-card garage-card">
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

        <div class="garage-card-bottom">
          <div class="garage-money-row">
            <span>تمام‌شده: <strong>${faMillion(totalCost)}</strong></span>
            <span>ارزش روز: <strong style="color:var(--teal-dark)">${faMillion(car.realValue)}</strong></span>
            <span class="garage-est-pill ${estCls}">${estText}</span>
          </div>

          <div class="upgrade-row">
            <button class="gbtn gbtn-sm gbtn-gold" data-wash="${car.uid}" ${car.washed || state.cash < washCost ? 'disabled' : ''}>
              ${icon('wash')} ${car.washed ? 'کارواش شده' : `کارواش و پولیش (${faMillion(washCost)})`}
            </button>
            ${repairables.length > 1 ? `
              <button class="gbtn gbtn-sm gbtn-teal" data-repair-all="${car.uid}" ${state.cash < totalRepairCost ? 'disabled' : ''}>
                ${icon('repair')} تعمیر کامل (${faMillion(totalRepairCost)})
              </button>
            ` : ''}
            ${repairBtns}
          </div>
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

export function renderShop({ onGoDesk, onOpenSettings }) {
  const container = document.getElementById('scene-shop');
  const city = getCityConfig(state);
  const currentHood = getNeighborhoodConfig(state);
  const nextHood = getNextNeighborhoodConfig(state);
  const nextGarage = GARAGE_LEVELS.find((g) => g.level === state.garageLevel + 1);
  const rent = getDailyRent(state);
  const cityMove = canRelocateToNextCity(CITIES, state);
  const currentCityIdx = CITIES.findIndex((c) => c.id === city.id);

  const hoodPreview = nextHood ? nextHood.previewImage : currentHood.previewImage;

  const staffHtml = STAFF_UPGRADES.map((u) => {
    const owned = !!state.staff[u.id];
    return `
      <div class="upgrade-item upgrade-card-visual ${owned ? 'owned' : ''}">
        <div class="upgrade-thumb icon-art">
          <img src="${u.image}" alt="${escapeHtml(u.name)}" />
        </div>
        <div class="upgrade-body">
          <span class="upgrade-title">${u.name}</span>
          <span class="upgrade-desc">${u.desc}</span>
        </div>
        <div class="upgrade-cta">
          ${owned
          ? '<span class="status-badge ok">فعال</span>'
          : `<button class="gbtn gbtn-sm gbtn-teal" data-hire="${u.id}" ${state.cash < u.cost ? 'disabled' : ''}>${faCompactPrice(u.cost)}</button>`}
        </div>
      </div>
    `;
  }).join('');

  const cityCardsHtml = CITIES.map((c, idx) => {
    const isCurrent = c.id === city.id;
    const isPassed = idx < currentCityIdx;
    const isNextActive = idx === currentCityIdx + 1 && !c.comingSoon;
    const isReadyToMove = isNextActive && cityMove.ready;

    let statusLabel = 'قفل';
    let statusClass = 'locked';
    if (isCurrent) {
      statusLabel = 'شهر فعلی شما';
      statusClass = 'current';
    } else if (isPassed) {
      statusLabel = 'تکمیل شده';
      statusClass = 'passed';
    } else if (c.comingSoon) {
      statusLabel = 'آپدیت بعدی';
      statusClass = 'soon';
    } else if (isReadyToMove) {
      statusLabel = 'آماده سفر!';
      statusClass = 'ready';
    } else if (isNextActive) {
      statusLabel = 'مقصد بعدی';
      statusClass = 'next';
    }

    const bonusText = c.marketPriceMult > 1
      ? `+${faNum(Math.round((c.marketPriceMult - 1) * 100))}٪ رونق بازار`
      : 'بازار پایه';

    const hoodsHtml = c.neighborhoods.map((h) => {
      let hCls = 'locked';
      if (isPassed || (isCurrent && h.level < state.shopLevel)) hCls = 'done';
      else if (isCurrent && h.level === state.shopLevel) hCls = 'active';
      return `<span class="city-hood-chip ${hCls}">${faNum(h.level)}. ${escapeHtml(h.name)}</span>`;
    }).join('');

    let footerCta = '';
    if (isCurrent) {
      footerCta = `<span class="status-badge ok city-cta-badge">شعبه فعال (${escapeHtml(currentHood.name)})</span>`;
    } else if (isPassed) {
      footerCta = '<span class="status-badge ok city-cta-badge">تکمیل شده</span>';
    } else if (c.comingSoon) {
      footerCta = '<span class="status-badge unk city-cta-badge">در آپدیت بعدی</span>';
    } else if (isNextActive) {
      footerCta = `
        <button class="gbtn gbtn-sm ${isReadyToMove ? 'gbtn-gold' : 'gbtn-teal'} city-cta-btn" data-relocate-city="${c.id}" ${isReadyToMove ? '' : 'disabled'}>
          ${icon('city')} سفر (${faCompactPrice(c.relocationCost)})
        </button>
      `;
    } else {
      footerCta = '<span class="status-badge unk city-cta-badge">قفل تا شهر قبل</span>';
    }

    const bannerStyle = `background-image: ${c.themeGradient || 'linear-gradient(135deg,#2a1c14,#0f766e)'};`;
    const cardImg = c.cardImage || c.previewImage;

    return `
      <div class="city-landmark-card ${statusClass}">
        <div class="city-card-banner" style="${bannerStyle}">
          <img class="city-card-photo" src="${cardImg}" alt="المان‌های شهر ${escapeHtml(c.name)}" />
          <div class="city-card-scrim"></div>
          <div class="city-card-top-badges">
            <span class="city-status-ribbon ${statusClass}">${statusLabel}</span>
            <span class="city-bonus-pill">${bonusText}</span>
          </div>
          <div class="city-card-title-overlay">
            <div class="city-card-name">${escapeHtml(c.name)}</div>
            <div class="city-card-region">${escapeHtml(c.regionTag)}</div>
          </div>
        </div>
        <div class="city-card-content">
          <div class="city-landmarks-line" title="${escapeHtml(c.landmarks || c.regionTag)}">${icon('city')} <span>${escapeHtml(c.landmarks || c.regionTag)}</span></div>
          <div class="city-card-summary">${escapeHtml(c.summary)}</div>
          <div class="city-hoods-list">${hoodsHtml}</div>
          <div class="city-card-footer">
            ${isNextActive && !isReadyToMove && cityMove.reason
              ? `<span class="upgrade-lock-note">${escapeHtml(cityMove.reason)}</span>`
              : `<span class="city-rent-note">اجاره پایه: ${c.rentBonus > 0 ? `+${faMillion(c.rentBonus)}` : 'پایه'}</span>`}
            ${footerCta}
          </div>
        </div>
      </div>
    `;
  }).join('');

  const upgradesContentHtml = `
    <div class="shop-columns">
      <div class="game-card">
        <div style="font-size:0.86rem; font-weight:900; color:var(--wood-dark);">ارتقای محله، پارکینگ و پرسنل</div>

        <div class="upgrade-item upgrade-card-visual ${!nextHood ? 'owned' : ''}">
          <div class="upgrade-thumb photo">
            <img src="${hoodPreview}" alt="محله ${escapeHtml(nextHood ? nextHood.name : currentHood.name)}" />
          </div>
          <div class="upgrade-body">
            <span class="upgrade-title">
              ${nextHood
                ? `ارتقا به محله «${escapeHtml(nextHood.name)}» (سطح ${faNum(nextHood.level)} ${escapeHtml(city.name)})`
                : `محله «${escapeHtml(currentHood.name)}» — بالاترین سطح ${escapeHtml(city.name)}`}
            </span>
            <span class="upgrade-desc">${nextHood ? escapeHtml(nextHood.desc) : 'به بهترین محله این شهر رسیدی! از تب شهرها به شهر بعدی سفر کن.'}</span>
          </div>
          <div class="upgrade-cta">
            ${nextHood
              ? `<button class="gbtn gbtn-sm gbtn-gold" id="btnUpgradeShop" ${state.cash < nextHood.cost ? 'disabled' : ''}>${faCompactPrice(nextHood.cost)}</button>`
              : `<button class="gbtn gbtn-sm gbtn-teal" id="btnJumpToCities">${icon('city')} شهرها</button>`}
          </div>
        </div>

        <div class="upgrade-item upgrade-card-visual ${!nextGarage ? 'owned' : ''}">
          <div class="upgrade-thumb icon-art">
            <img src="${(nextGarage || GARAGE_LEVELS[0]).image}" alt="پارکینگ" />
          </div>
          <div class="upgrade-body">
            <span class="upgrade-title">ظرفیت پارکینگ: ${faNum(getGarageCapacity(state))} خودرو</span>
            <span class="upgrade-desc">${nextGarage ? `افزایش ظرفیت به ${faNum(nextGarage.capacity)} خودرو (+۱ جای پارک جدید).` : 'ظرفیت پارکینگ در حداکثر (۸ خودرو) است!'}</span>
          </div>
          <div class="upgrade-cta">
            ${nextGarage
              ? `<button class="gbtn gbtn-sm gbtn-gold" id="btnUpgradeGarage" ${state.cash < nextGarage.cost ? 'disabled' : ''}>+۱ جا (${faCompactPrice(nextGarage.cost)})</button>`
              : '<span class="status-badge ok">حداکثر</span>'}
          </div>
        </div>

        ${staffHtml}
      </div>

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
          <div style="font-size:0.84rem; font-weight:900; color:var(--wood-dark);">کارنامه بنگاه (${escapeHtml(city.name)} — ${escapeHtml(currentHood.name)})</div>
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
              <div class="stat-label">مچ‌گیری دلال‌ها</div>
              <div class="stat-val" style="color:var(--teal-dark)">${faNum(state.stats.liarsCaught || 0)}</div>
            </div>
          </div>
          <div class="ledger-row"><span>ضریب رونق بازار ${escapeHtml(city.name)}:</span><strong style="color:var(--teal-dark)">${city.marketPriceMult > 1 ? `+${faNum(Math.round((city.marketPriceMult - 1) * 100))}٪` : 'پایه'}</strong></div>
          <div class="ledger-row"><span>اجاره روزانه فعلی:</span><strong style="color:var(--red)">${faMillion(rent)}</strong></div>
          <div class="ledger-row" style="border:none;"><span>بهترین سود تک‌معامله:</span><strong style="color:var(--green)">${faMillion(state.stats.bestDealProfit)}</strong></div>
        </div>

        <div class="game-card" style="flex-direction:row; align-items:center; justify-content:space-between;">
          <div>
            <div style="font-size:0.8rem; font-weight:900; color:var(--wood-dark);">تنظیمات و ذخیره خودکار</div>
            <div style="font-size:0.7rem; font-weight:700; color:var(--green);">پیشرفت شما به‌صورت خودکار ذخیره می‌شود</div>
          </div>
          <button class="gbtn gbtn-sm gbtn-wood" id="btnShopOpenSettings">${icon('settings')} تنظیمات</button>
        </div>
      </div>
    </div>
  `;

  container.innerHTML = `
    <div class="full-panel-scene">
      <div class="scene-header">
        <h2>${icon('shop', 'lg')} مدیریت ${escapeHtml(getFullShopTitle(state))} • ${escapeHtml(city.name)}</h2>
        <div class="shop-header-actions">
          <div class="shop-subtabs" role="tablist">
            <button class="shop-subtab ${activeShopTab === 'upgrades' ? 'active' : ''}" data-shop-tab="upgrades" role="tab" aria-selected="${activeShopTab === 'upgrades'}">
              ${icon('shop')} ارتقا و پرسنل
            </button>
            <button class="shop-subtab ${activeShopTab === 'cities' ? 'active' : ''}" data-shop-tab="cities" role="tab" aria-selected="${activeShopTab === 'cities'}">
              ${icon('city')} شهرها ${cityMove.ready ? '<span class="subtab-ready-dot"></span>' : ''}
            </button>
          </div>
          <button class="gbtn gbtn-sm gbtn-gold" id="btnBackDeskShop">بازگشت به میز</button>
        </div>
      </div>

      ${activeShopTab === 'cities'
        ? `<div class="cities-visual-grid">${cityCardsHtml}</div>`
        : upgradesContentHtml}
    </div>
  `;

  document.getElementById('btnBackDeskShop').onclick = onGoDesk;

  container.querySelectorAll('[data-shop-tab]').forEach((btn) => {
    btn.onclick = () => {
      AudioFX.playSFX('click');
      activeShopTab = btn.getAttribute('data-shop-tab');
      renderShop({ onGoDesk, onOpenSettings });
    };
  });

  const jumpBtn = document.getElementById('btnJumpToCities');
  if (jumpBtn) {
    jumpBtn.onclick = () => {
      AudioFX.playSFX('click');
      activeShopTab = 'cities';
      renderShop({ onGoDesk, onOpenSettings });
    };
  }

  const upShop = document.getElementById('btnUpgradeShop');
  if (upShop) upShop.onclick = upgradeShop;

  container.querySelectorAll('[data-relocate-city]').forEach((btn) => {
    btn.onclick = relocateToNextCity;
  });

  const upGarage = document.getElementById('btnUpgradeGarage');
  if (upGarage) upGarage.onclick = upgradeGarage;

  container.querySelectorAll('[data-hire]').forEach((b) => {
    b.onclick = () => hireStaff(b.getAttribute('data-hire'));
  });

  const payBtn = document.getElementById('btnShopPayLoan');
  if (payBtn) payBtn.onclick = payLoan;

  const openSetBtn = document.getElementById('btnShopOpenSettings');
  if (openSetBtn) {
    openSetBtn.onclick = () => {
      AudioFX.playSFX('click');
      if (onOpenSettings) onOpenSettings();
    };
  }

  const citiesGrid = container.querySelector('.cities-visual-grid');
  if (citiesGrid) {
    citiesGrid.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        citiesGrid.scrollLeft -= e.deltaY;
      }
    }, { passive: false });
  }
}

export function renderCollection(onGoDesk) {
  const container = document.getElementById('scene-collection');
  if (!container) return;

  const claimed = Array.isArray(state.claimedAchievements) ? state.claimedAchievements : [];
  const totalTrophies = ACHIEVEMENTS.length;
  const claimedCount = claimed.length;
  const claimableCount = getClaimableAchievements(ACHIEVEMENTS, state).length;

  const album = state.album && typeof state.album === 'object' ? state.album : {};
  const totalModels = CAR_MODELS.length;
  const unlockedModels = countUnlockedAlbumModels();
  const albumPct = totalModels > 0 ? Math.round((unlockedModels / totalModels) * 100) : 0;

  let bodyHtml = '';
  if (activeCollectionTab === 'trophies') {
    const sorted = [...ACHIEVEMENTS].sort((a, b) => {
      const aClaimed = claimed.includes(a.id);
      const bClaimed = claimed.includes(b.id);
      const aReady = !aClaimed && evaluateAchievement(a, state).unlocked;
      const bReady = !bClaimed && evaluateAchievement(b, state).unlocked;
      if (aReady !== bReady) return aReady ? -1 : 1;
      if (aClaimed !== bClaimed) return aClaimed ? 1 : -1;
      return 0;
    });

    const formatMetricVal = (ach, val) => {
      if (ach.metric === 'cash' || ach.metric === 'totalProfit' || ach.metric === 'bestDealProfit') {
        return faCompactPrice(val);
      }
      return faNum(val);
    };

    const cardsHtml = sorted.map((ach) => {
      const isClaimed = claimed.includes(ach.id);
      const ev = evaluateAchievement(ach, state);
      const isReady = !isClaimed && ev.unlocked;
      const cardCls = isClaimed ? 'claimed' : (isReady ? 'ready' : 'locked');
      const medalIconName = `medal_${ach.tier}`;

      return `
        <div class="trophy-card ${cardCls} tier-${ach.tier}">
          <div class="trophy-medal tier-${ach.tier}">
            ${icon(ach.icon, 'lg')}
            <span class="trophy-medal-badge" aria-hidden="true">${icon(medalIconName)}</span>
          </div>
          <div class="trophy-body">
            <div class="trophy-title-row">
              <span class="trophy-title">${escapeHtml(ach.title)}</span>
            </div>
            <div class="trophy-desc">${escapeHtml(ach.desc)}</div>
            <div class="trophy-progress-row">
              <div class="trophy-progress-track">
                <div class="trophy-progress-fill" style="width:${ev.pct}%"></div>
              </div>
              <span class="trophy-progress-text">${formatMetricVal(ach, Math.min(ev.current, ev.target))} / ${formatMetricVal(ach, ev.target)}</span>
            </div>
          </div>
          <div class="trophy-cta">
            <span class="trophy-reward-pill">+${faCompactPrice(ach.reward)}</span>
            ${isClaimed
              ? '<span class="status-badge ok">ثبت شد</span>'
              : (isReady
                ? `<button class="gbtn gbtn-sm gbtn-gold" data-claim-ach="${ach.id}">دریافت جایزه</button>`
                : '<span class="status-badge unk">در جریان</span>')}
          </div>
        </div>
      `;
    }).join('');

    bodyHtml = `<div class="trophies-grid">${cardsHtml}</div>`;
  } else {
    const tierLabels = { 1: 'اقتصادی', 2: 'میان‌رده', 3: 'لوکس' };
    const cardsHtml = CAR_MODELS.map((model) => {
      const entry = album[getAlbumEntryKey(model)];
      const bought = entry?.bought || 0;
      const sold = entry?.sold || 0;
      const isUnlocked = bought > 0 || sold > 0;

      return `
        <div class="album-car-card ${isUnlocked ? 'unlocked' : 'locked'}">
          <div class="album-card-top">
            <span class="album-tier-tag tier-${model.tier}">${tierLabels[model.tier] || 'ویژه'}</span>
          </div>
          <div class="album-photo-frame">
            <img src="${ASSETS.car(model.id)}" alt="${escapeHtml(model.name)}" />
          </div>
          <div class="album-card-info">
            <div class="album-car-name">${escapeHtml(model.name)}</div>
            <div class="album-car-meta">مدل ${formatCarYear(model.minYear)} تا ${formatCarYear(model.maxYear)}</div>
          </div>
          <div class="album-card-status">
            ${isUnlocked
              ? `<span class="status-badge ok">${faNum(bought)} خرید • ${faNum(sold)} فروش</span>`
              : '<span class="status-badge unk">در انتظار معامله</span>'}
          </div>
        </div>
      `;
    }).join('');

    bodyHtml = `
      <div class="collection-subbar">
        <div class="album-progress-pill">
          <span>تکمیل کلکسیون خودروها: ${faNum(unlockedModels)} از ${faNum(totalModels)} (${faNum(albumPct)}٪)</span>
          <div class="album-progress-mini">
            <div class="album-progress-mini-fill" style="width:${albumPct}%"></div>
          </div>
        </div>
      </div>
      <div class="album-grid">${cardsHtml}</div>
    `;
  }

  container.innerHTML = `
    <div class="full-panel-scene">
      <div class="scene-header">
        <h2>${icon(activeCollectionTab === 'trophies' ? 'trophy' : 'album', 'lg')} افتخارات و آلبوم</h2>
        <div class="shop-header-actions">
          <div class="shop-subtabs" role="tablist">
            <button class="shop-subtab ${activeCollectionTab === 'trophies' ? 'active' : ''}" data-collection-tab="trophies" role="tab" aria-selected="${activeCollectionTab === 'trophies'}">
              ${icon('trophy')} افتخارات (${faNum(claimedCount)}/${faNum(totalTrophies)})
              ${claimableCount > 0 ? '<span class="subtab-ready-dot"></span>' : ''}
            </button>
            <button class="shop-subtab ${activeCollectionTab === 'album' ? 'active' : ''}" data-collection-tab="album" role="tab" aria-selected="${activeCollectionTab === 'album'}">
              ${icon('album')} آلبوم ماشین‌ها (${faNum(unlockedModels)}/${faNum(totalModels)})
            </button>
          </div>
          <button class="gbtn gbtn-sm gbtn-gold" id="btnBackDeskCollection">بازگشت به میز</button>
        </div>
      </div>
      ${bodyHtml}
    </div>
  `;

  const backBtn = document.getElementById('btnBackDeskCollection');
  if (backBtn) backBtn.onclick = onGoDesk;

  container.querySelectorAll('[data-collection-tab]').forEach((btn) => {
    btn.onclick = () => {
      AudioFX.playSFX('click');
      activeCollectionTab = btn.getAttribute('data-collection-tab');
      renderCollection(onGoDesk);
    };
  });

  container.querySelectorAll('[data-claim-ach]').forEach((btn) => {
    btn.onclick = () => claimAchievement(btn.getAttribute('data-claim-ach'));
  });
}

function openStoreCheckoutModal(productId, storeId) {
  const modal = document.getElementById('modalStoreCheckout');
  const body = document.getElementById('modalStoreCheckoutBody');
  const product = getStoreProduct(productId);
  const store = getStoreInfo(storeId);
  if (!modal || !body || !product) return;

  const hasNative = !!detectNativeBillingBridge(store.id);
  const sku = product.sku?.[store.id] || product.id;

  body.innerHTML = `
    <div class="checkout-store-banner store-${store.id}">
      ${icon(store.id, 'lg')}
      <div>
        <div class="checkout-store-title">درگاه پرداخت درون‌برنامه‌ای ${escapeHtml(store.name)}</div>
        <div class="checkout-store-sub">${escapeHtml(store.badge)} • شناسه: <code>${escapeHtml(sku)}</code></div>
      </div>
    </div>

    <div class="checkout-product-box">
      <div class="checkout-product-title">${escapeHtml(product.title)}</div>
      <div class="checkout-product-sub">${escapeHtml(product.subtitle)}</div>
      <ul class="checkout-perks">
        ${(product.perks || []).map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
      </ul>
    </div>

    <div class="ledger-row total">
      <span>مبلغ قابل پرداخت:</span>
      <strong style="color:var(--green)">${escapeHtml(product.priceLabel)}</strong>
    </div>

    <div class="checkout-env-note">
      ${hasNative
        ? `درگاه اصلی ${escapeHtml(store.name)} متصل است و تراکنش از طریق اپلیکیشن ${escapeHtml(store.name)} انجام می‌شود.`
        : `نسخه پیش‌نمایش وب: برای انتقال واقعی به درگاه ${escapeHtml(store.name)} در خروجی اندروید، پلاگین Poolakey / Myket IAB به صورت خودکار فعال می‌شود.`}
    </div>

    <div class="checkout-actions">
      <button class="gbtn gbtn-green" id="btnConfirmCheckout">تایید و پرداخت (${escapeHtml(product.priceLabel)})</button>
      <button class="gbtn gbtn-wood" id="btnCancelCheckout">انصراف</button>
    </div>
  `;

  modal.classList.add('open');

  document.getElementById('btnCancelCheckout').onclick = () => {
    AudioFX.playSFX('click');
    modal.classList.remove('open');
  };

  document.getElementById('btnConfirmCheckout').onclick = async () => {
    const btn = document.getElementById('btnConfirmCheckout');
    if (btn) btn.disabled = true;
    await purchaseStoreProduct(product.id, store.id);
    modal.classList.remove('open');
  };
}

export function renderStore(onGoDesk) {
  const container = document.getElementById('scene-store');
  if (!container) return;

  if (!state.billing || typeof state.billing !== 'object') {
    state.billing = { preferredStore: 'bazaar', starterPackPurchased: false, purchaseHistory: [] };
  }
  const activeStoreId = state.billing.preferredStore === 'myket' ? 'myket' : 'bazaar';
  const activeStore = getStoreInfo(activeStoreId);
  const starter = getStoreProduct('starter_pack');
  const cashPacks = STORE_PRODUCTS.filter((p) => p.type === 'cash');
  const starterOwned = !!state.billing.starterPackPurchased;

  const storeButtonsHtml = IAP_STORES.map((s) => `
    <button
      type="button"
      class="store-gateway-btn ${activeStoreId === s.id ? 'active' : ''}"
      data-store="${s.id}"
    >
      ${icon(s.id)}
      <span>${escapeHtml(s.name)}</span>
    </button>
  `).join('');

  const packsHtml = cashPacks.map((p) => `
    <div class="store-card store-pack-card">
      <div class="store-pack-badge">${escapeHtml(p.badge)}</div>
      <div class="store-pack-icon">${icon(p.icon, 'lg')}</div>
      <div class="store-pack-title">${escapeHtml(p.title)}</div>
      <div class="store-pack-reward">+${faMillion(p.cashReward)}</div>
      <div class="store-pack-sub">${escapeHtml(p.subtitle)}</div>
      <button type="button" class="gbtn gbtn-teal store-buy-btn" data-buy-product="${p.id}">
        خرید • ${escapeHtml(p.priceLabel)}
      </button>
    </div>
  `).join('');

  container.innerHTML = `
    <div class="full-panel-scene">
      <div class="scene-header">
        <h2>${icon('store', 'lg')} فروشگاه بنگاه‌دار</h2>
        <div class="shop-header-actions">
          <div class="store-gateway-tabs" role="group" aria-label="انتخاب مارکت پرداخت">
            <span class="store-gateway-label">درگاه پرداخت:</span>
            ${storeButtonsHtml}
          </div>
          <button class="gbtn gbtn-sm gbtn-gold" id="btnBackDeskStore">بازگشت به میز</button>
        </div>
      </div>

      <div class="store-scene-wrap">
        <div class="store-card store-starter-card ${starterOwned ? 'owned' : ''}">
          <div class="store-starter-head">
            <span class="store-starter-badge">${escapeHtml(starter.badge)}</span>
            <span class="store-bridge-pill store-${activeStore.id}">
              ${icon(activeStore.id)} اتصال به ${escapeHtml(activeStore.name)}
            </span>
          </div>
          <div class="store-starter-main">
            <div class="store-starter-icon-box">${icon('star', 'lg')}</div>
            <div class="store-starter-info">
              <div class="store-starter-title">${escapeHtml(starter.title)}</div>
              <div class="store-starter-sub">${escapeHtml(starter.subtitle)}</div>
              <div class="store-starter-perks">
                ${starter.perks.map((perk) => `<span class="store-perk-chip">${escapeHtml(perk)}</span>`).join('')}
              </div>
            </div>
            <div class="store-starter-cta">
              ${starter.oldPriceLabel ? `<span class="store-old-price">${escapeHtml(starter.oldPriceLabel)}</span>` : ''}
              <button
                type="button"
                class="gbtn ${starterOwned ? 'gbtn-green' : 'gbtn-gold'} store-buy-btn"
                data-buy-product="${starter.id}"
                ${starterOwned ? 'disabled' : ''}
              >
                ${starterOwned ? 'فعال شده روی بنگاه' : `خرید استارترپک • ${escapeHtml(starter.priceLabel)}`}
              </button>
            </div>
          </div>
        </div>

        <div class="store-packs-grid">${packsHtml}</div>
      </div>
    </div>
  `;

  const backBtn = document.getElementById('btnBackDeskStore');
  if (backBtn) backBtn.onclick = onGoDesk;

  container.querySelectorAll('[data-store]').forEach((btn) => {
    btn.onclick = () => {
      AudioFX.playSFX('click');
      const nextStore = btn.getAttribute('data-store') === 'myket' ? 'myket' : 'bazaar';
      state.billing.preferredStore = nextStore;
      saveState();
      renderStore(onGoDesk);
    };
  });

  container.querySelectorAll('[data-buy-product]').forEach((btn) => {
    btn.onclick = () => {
      AudioFX.playSFX('click');
      const productId = btn.getAttribute('data-buy-product');
      openStoreCheckoutModal(productId, activeStoreId);
    };
  });
}

export function renderSettingsModal({ onToggleMute, onOpenTutorial, onOpenReset }) {
  const modal = document.getElementById('modalSettings');
  const body = document.getElementById('modalSettingsBody');

  const draw = () => {
    body.innerHTML = `
      <div class="settings-header">
        <h3 class="modal-title" style="border:none; padding:0; text-align:right; display:flex; align-items:center; gap:6px;">
          ${icon('settings', 'lg')} تنظیمات بازی
        </h3>
        <button class="gbtn gbtn-sm gbtn-wood" id="btnCloseSettings" aria-label="بستن">${icon('close')}</button>
      </div>

      <div class="settings-section">
        <div class="settings-section-title">صدا و صداپیشگی</div>
        <div class="settings-mute-row">
          <span>وضعیت کلی صدا</span>
          <button class="gbtn gbtn-sm ${state.audio.muted ? 'gbtn-red' : 'gbtn-teal'}" id="btnSettingsMute">
            ${icon(state.audio.muted ? 'sound_off' : 'sound_on')}
            ${state.audio.muted ? 'صدا قطع است' : 'صدا روشن است'}
          </button>
        </div>
        <div class="volume-row">
          <span>موسیقی متن</span>
          <input type="range" id="settingsVolBgm" min="0" max="1" step="0.05" value="${state.audio.bgmVolume}" />
        </div>
        <div class="volume-row">
          <span>افکت‌ها و صدای مشتری‌ها</span>
          <input type="range" id="settingsVolSfx" min="0" max="1" step="0.05" value="${state.audio.sfxVolume}" />
        </div>
      </div>

      <div class="settings-actions-row">
        <button class="gbtn gbtn-sm gbtn-gold" id="btnSettingsHelp">
          ${icon('help')} راهنمای بازی
        </button>
        <button class="gbtn gbtn-sm gbtn-red" id="btnSettingsReset">
          شروع مجدد بازی
        </button>
      </div>

      <div class="test-tools-box">
        <div class="test-tools-title">حالت تست (نسخه آزمایشی)</div>
        <div class="test-tools-sub">افزایش سریع سرمایه و اعتبار برای تست محله‌ها و سفر به شیراز</div>
        <div class="test-tools-btns">
          <button class="gbtn gbtn-sm gbtn-green" id="btnTestCash1B">+ ۱ میلیارد</button>
          <button class="gbtn gbtn-sm gbtn-gold" id="btnTestCash5B">+ ۵ میلیارد</button>
          <button class="gbtn gbtn-sm gbtn-teal" id="btnTestRep">+ ۲۰ اعتبار</button>
        </div>
      </div>
    `;

    const close = () => {
      AudioFX.playSFX('click');
      modal.classList.remove('open');
    };

    document.getElementById('btnCloseSettings').onclick = close;
    document.getElementById('btnSettingsMute').onclick = () => {
      if (onToggleMute) onToggleMute();
      draw();
    };
    document.getElementById('settingsVolBgm').oninput = (e) => {
      const v = Number(e.target.value);
      state.audio.bgmVolume = v;
      AudioFX.setBgmVolume(v);
      saveState();
    };
    document.getElementById('settingsVolSfx').oninput = (e) => {
      const v = Number(e.target.value);
      state.audio.sfxVolume = v;
      AudioFX.setSfxVolume(v);
      saveState();
    };
    document.getElementById('btnSettingsHelp').onclick = () => {
      modal.classList.remove('open');
      AudioFX.playSFX('click');
      if (onOpenTutorial) onOpenTutorial();
    };
    document.getElementById('btnSettingsReset').onclick = () => {
      modal.classList.remove('open');
      if (onOpenReset) onOpenReset();
    };
    document.getElementById('btnTestCash1B').onclick = () => grantTestCash(1000);
    document.getElementById('btnTestCash5B').onclick = () => grantTestCash(5000);
    document.getElementById('btnTestRep').onclick = () => grantTestReputation(20);
  };

  draw();
  modal.classList.add('open');
}

export function renderWelcomeModal(onStart) {
  const modal = document.getElementById('modalWelcome');
  const body = document.getElementById('modalWelcomeBody');
  const suggestions = ['اعتماد', 'خلیج', 'پارس', 'ساحل', 'ستاره'];

  body.innerHTML = `
    <div style="font-size:0.82rem; font-weight:800; color:#fde68a;">شروع مسیر از محله بهمنی بوشهر تا شهرهای بزرگ!</div>
    <div class="signboard-preview">
      <div class="signboard-sub">تابلوی رسمی بنگاه شما — بوشهر، محله بهمنی</div>
      <div class="signboard-main" id="liveSignPreview">بنگاه بهمنی اعتماد</div>
    </div>
    <div style="font-size:0.8rem; font-weight:700;">اسم دلخواه بنگاهت رو بنویس تا تابلوش رو بزنیم سر درِ مغازه:</div>
    <input type="text" class="shop-name-input" id="inputShopName" maxlength="18" placeholder="مثلاً: اعتماد، خلیج، پارس..." value="اعتماد" />
    <div class="name-chips">
      ${suggestions.map((s) => `<button type="button" class="name-chip" data-suggest="${s}">${s}</button>`).join('')}
    </div>
    <button class="gbtn gbtn-gold" id="btnStartCareer" data-start="true" style="width:100%; max-width:340px; font-size:0.9rem;">
      ${icon('key')} نصب تابلو و باز کردن کرکره مغازه!
    </button>
  `;

  const input = document.getElementById('inputShopName');
  const preview = document.getElementById('liveSignPreview');

  const syncPreview = () => {
    const val = sanitizeShopName(input.value, 'اعتماد');
    preview.textContent = `بنگاه بهمنی ${val}`;
  };

  syncPreview();
  input.oninput = syncPreview;
  body.querySelectorAll('[data-suggest]').forEach((chip) => {
    chip.onclick = () => {
      AudioFX.playSFX('click');
      input.value = chip.getAttribute('data-suggest');
      syncPreview();
    };
  });

  const confirmStart = () => {
    const chosen = sanitizeShopName(input.value, 'اعتماد');
    modal.classList.remove('open');
    onStart(chosen);
  };

  input.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      confirmStart();
    }
  };
  document.getElementById('btnStartCareer').onclick = confirmStart;

  modal.classList.add('open');
}

export function renderNewspaperModal(isMorningStart = false, onClosed = null) {
  const modal = document.getElementById('modalNewspaper');
  const body = document.getElementById('modalNewspaperBody');
  const news = getDailyNews(state);
  const city = getCityConfig(state);
  const hood = getNeighborhoodConfig(state);
  const shopTitle = escapeHtml(getFullShopTitle(state));
  const trendColor = news.dollarTrend === 'up' ? 'var(--red)' : (news.dollarTrend === 'down' ? 'var(--green)' : 'var(--teal-dark)');
  const newsImgPath = ASSETS.news(news.id);

  body.innerHTML = `
    <div class="news-top-bar">
      <span>سال دوازدهم • شماره ${faNum(1420 + state.day)}</span>
      <span>چاپ صبح ${escapeHtml(city.newspaperCity)} • روز کاری ${faNum(state.day)}</span>
      <span>بها: ۵٬۰۰۰ تومان</span>
    </div>

    <div class="news-masthead">
      <div class="news-ear">
        <strong>ویژه‌نامه</strong>
        <span>اتحادیه ${escapeHtml(city.name)}</span>
      </div>
      <div class="news-brand-center">
        <div class="news-title-main">${escapeHtml(city.newspaperTitle)}</div>
        <div class="news-tagline">${escapeHtml(city.newspaperTagline)}</div>
      </div>
      <div class="news-ear">
        <strong>نبض بازار</strong>
        <span style="color:${trendColor}">${news.dollarRate}</span>
      </div>
    </div>

    <div class="news-ticker-bar">
      <span class="news-edition-tag">${news.editionLabel || 'خبر روز'}</span>
      <span class="news-ticker-text">${news.subhead}</span>
    </div>

    <div class="news-body-grid">
      <article class="news-main-col">
        <h2 class="news-headline">${news.headline}</h2>
        <div class="news-lead-split">
          <figure class="news-photo-frame">
            <img id="newsPhotoImg" src="${newsImgPath}" alt="${news.headline}" />
            <figcaption>${news.photoCaption || news.subhead}</figcaption>
          </figure>
          <div class="news-story-col">
            <p class="news-article">${news.article}</p>
            <div class="news-effect-stamp">
              ${news.effectSummary}
            </div>
          </div>
        </div>
      </article>

      <aside class="news-side-col">
        <div class="market-board">
          <div class="market-board-title">تابلوی شاخص بازار ${escapeHtml(city.name)}</div>
          <div class="market-row"><span>نرخ ارز (دلار):</span><strong style="color:${trendColor}">${news.dollarRate}</strong></div>
          <div class="market-row"><span>فضای معاملات:</span><strong>${news.marketMood}</strong></div>
          <div class="market-row"><span>داغ‌ترین بخش:</span><strong style="color:var(--teal-dark)">${news.hotSegment}</strong></div>
        </div>

        <div class="news-rumor-box">
          <div class="news-rumor-head">ستون حاشیه و گپ بازار</div>
          <p>${news.sideRumor}</p>
        </div>

        <div class="news-classified">
          <div class="news-classified-head">آگهی ویژه نمایشگاه‌داران ${escapeHtml(city.name)}</div>
          <div>
            «${shopTitle}» (${escapeHtml(hood.name)}) خریدار نقدی خودروی سالم و کارشناسی‌شده شما با بهترین قیمت!
          </div>
        </div>
      </aside>
    </div>

    <div class="news-footer-bar">
      <button class="gbtn gbtn-teal gbtn-sm" id="btnCloseNewspaper" style="min-width:230px; padding:7px 14px; font-size:0.78rem;">
        ${icon('tea')} ${isMorningStart ? 'تا کردن روزنامه و باز کردن مغازه' : 'بستن روزنامه'}
      </button>
    </div>
  `;

  attachImgFallback(document.getElementById('newsPhotoImg'), newsImgPath);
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
        AudioFX.playVoice(state.currentCustomer, 'greet', state.currentCustomer.dialogue);
      }, 160);
    }
    if (typeof onClosed === 'function') onClosed();
  };
}

export function renderTutorialModal(onComplete = null) {
  const modal = document.getElementById('modalTutorial');
  const body = document.getElementById('modalTutorialBody');
  let stepIdx = 0;

  const finish = () => {
    AudioFX.playSFX('click');
    modal.classList.remove('open');
    state.tutorialDone = true;
    saveState();
    if (typeof onComplete === 'function') onComplete();
  };

  const draw = () => {
    const step = TUTORIAL_STEPS[stepIdx] || TUTORIAL_STEPS[0];
    const isFirst = stepIdx === 0;
    const isLast = stepIdx === TUTORIAL_STEPS.length - 1;

    body.innerHTML = `
      <div class="tutorial-top-row">
        <span class="tutorial-step-badge">${step.badge}</span>
        <button class="tutorial-skip-btn" id="btnTutorialSkip" type="button">رد کردن</button>
      </div>
      <div class="tutorial-icon-ring">${icon(step.icon, 'lg')}</div>
      <h3 class="tutorial-title">${step.title}</h3>
      <p class="tutorial-body">${step.body}</p>
      <div class="tutorial-dots" aria-hidden="true">
        ${TUTORIAL_STEPS.map((_, idx) => `<span class="tutorial-dot ${idx === stepIdx ? 'active' : ''}"></span>`).join('')}
      </div>
      <div class="tutorial-actions ${isFirst ? 'single' : ''}">
        ${!isFirst ? '<button class="gbtn gbtn-wood gbtn-sm" id="btnTutorialPrev" type="button">قبلی</button>' : ''}
        <button class="gbtn ${isLast ? 'gbtn-gold' : 'gbtn-teal'}" id="btnTutorialNext" type="button">
          ${isLast ? 'متوجه شدم، بزن بریم!' : 'قدم بعدی'}
        </button>
      </div>
    `;

    document.getElementById('btnTutorialSkip').onclick = finish;
    const prevBtn = document.getElementById('btnTutorialPrev');
    if (prevBtn) {
      prevBtn.onclick = () => {
        AudioFX.playSFX('click');
        stepIdx = Math.max(0, stepIdx - 1);
        draw();
      };
    }
    document.getElementById('btnTutorialNext').onclick = () => {
      if (isLast) {
        finish();
      } else {
        AudioFX.playSFX('click');
        stepIdx += 1;
        draw();
      }
    };
  };

  draw();
  modal.classList.add('open');
}

export function renderContractModal(summary) {
  const modal = document.getElementById('modalContract');
  const body = document.getElementById('modalContractBody');
  const isLast = state.customerIndex + 1 >= state.customersPerDay;
  const nextLabel = isLast ? 'بستن مغازه و دخل‌وخرج' : 'مشتری بعدی';
  const shopTitle = escapeHtml(getFullShopTitle(state));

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
      <div class="ledger-row"><span>فروشنده:</span><span>${escapeHtml(custName)}</span></div>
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
      <div class="ledger-row"><span>خریدار:</span><span>${escapeHtml(custName)}</span></div>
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
    document.body.dataset.state = 'gameover';
    saveState();
    body.innerHTML = `
      <h3 class="modal-title" style="color:var(--red);">ورشکست شدی!</h3>
      <p style="text-align:center; font-size:0.82rem; font-weight:800; line-height:1.65; margin:0;">
        کرکره ${escapeHtml(getFullShopTitle(state))} پایین کشیده شد! نه پول اجاره ${faMillion(rent)} رو داری، نه ماشینی تو پارکینگ مونده و بدهی وام هم سر جاشه.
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

    const effectiveLoanRepay = getEffectiveLoanRepay(state);
    rescueHtml = `
      <div style="background:var(--red-bg); border:2px solid var(--red); border-radius:10px; padding:8px;">
        <div style="font-size:0.78rem; font-weight:900; color:var(--red); text-align:center;">
          موجودی برای اجاره‌ی ${faMillion(rent)} کم است!
        </div>
        ${state.loanDebt === 0 ? `<button class="gbtn gbtn-gold" style="width:100%; margin-top:6px;" id="btnTakeLoan">وام فوری ${faMillion(LOAN_AMOUNT)} (بازپرداخت ${faMillion(effectiveLoanRepay)})</button>` : ''}
        ${state.garage.length > 0 ? `<div style="font-size:0.71rem; font-weight:800; margin-top:7px;">یا حراج فوری خودرو (۷۵٪ ارزش):</div>${auctionList}` : ''}
      </div>
    `;
  }

  body.innerHTML = `
    <h3 class="modal-title">دفتر دخل و خرج روز ${faNum(state.day)}</h3>
    <div class="ledger-row"><span>خرید خودرو (${faNum(log.buys)}):</span><span style="color:var(--red)">-${faMillion(log.buySpent)}</span></div>
    <div class="ledger-row"><span>فروش خودرو (${faNum(log.sells)}):</span><span style="color:var(--green)">+${faMillion(log.sellEarned)}</span></div>
    <div class="ledger-row"><span>تست، کارشناسی، چایی و تعمیر:</span><span style="color:var(--orange)">-${faMillion(log.extraSpent)}</span></div>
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