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