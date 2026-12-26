import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BASE_ENGINE_TEST_COST,
  BASE_TEA_COST,
  STAFF_TEA_COST,
  escapeHtml,
  sanitizeShopName,
  formatPrice,
  formatCompactPrice,
  getEngineTestCost,
  getTeaCost,
  computeInspectCost,
  computeWashCost,
  computeDailyRent,
  computeLoanRepay,
  pickNonRepeating,
  getCustomerSpriteKey,
  filterNonRepeatingCustomers,
  getSliderRiskMode,
  computeLoanInterest,
  getCityById,
  getNextCityConfig,
  canRelocateToNextCity,
  calculateGarageEstProfit,
  evaluateAchievement,
  getClaimableAchievements,
  CHARACTER_FLAGS,
  transliteratePersianName,
  parseCharacterAssetFilename,
  getAlbumEntryKey,
  recordCarInAlbum,
  applyStorePurchaseToState,
  normalizeLoadedState
} from './logic.js';
import { createFreshState, spawnCustomer } from './state.js';
import { STORE_PRODUCTS, getStoreProduct, isOneTimeProductPurchased } from './billing/products.js';
import { STORE_INFO as BAZAAR_INFO } from './billing/bazaar.js';
import { STORE_INFO as MYKET_INFO } from './billing/myket.js';
import {
  ASSETS,
  CAR_MODELS,
  DEFECT_POOL,
  ARCHETYPES,
  CITIES,
  DIALECT_DIALOGUES,
  STAFF_UPGRADES,
  GARAGE_LEVELS,
  ACHIEVEMENTS,
  CUSTOMER_TRAITS,
  MARKET_NEWS,
  LOAN_AMOUNT,
  LOAN_REPAY,
  TUTORIAL_STEPS
} from './data.js';

test('escapeHtml neutralizes HTML and attribute injection characters', () => {
  assert.equal(escapeHtml('اتوگالری "اعتماد" <script>'), 'اتوگالری &quot;اعتماد&quot; &lt;script&gt;');
  assert.equal(escapeHtml("علی & شرکا 'تهران'"), 'علی &amp; شرکا &#39;تهران&#39;');
  assert.equal(escapeHtml(null), '');
});

test('sanitizeShopName trims, enforces length, and falls back when blank', () => {
  assert.equal(sanitizeShopName('  پارس   تهران  '), 'پارس تهران');
  assert.equal(sanitizeShopName('   '), 'اعتماد');
  assert.equal(sanitizeShopName('یک نام بسیار طولانی که بیشتر از هجده کاراکتر دارد').length, 18);
});

test('formatPrice and formatCompactPrice format millions and billions cleanly in Persian', () => {
  assert.equal(formatPrice(420), '۴۲۰ میلیون');
  assert.equal(formatPrice(999), '۹۹۹ میلیون');
  assert.equal(formatPrice(1000), '۱ میلیارد');
  assert.equal(formatPrice(2560), '۲٫۵۶ میلیارد');
  assert.equal(formatPrice(2500), '۲٫۵ میلیارد');
  assert.equal(formatPrice(-1250), '-۱٫۲۵ میلیارد');

  assert.equal(formatCompactPrice(420), '۴۲۰ م');
  assert.equal(formatCompactPrice(2560), '۲٫۵۶ میلیارد');
});

test('engine test, tea, wash, inspect, rent, and loan discounts respond to all staff/equipment upgrades', () => {
  assert.equal(STAFF_UPGRADES.length, 7);
  assert.equal(getEngineTestCost({ diagScanner: false }), BASE_ENGINE_TEST_COST);
  assert.equal(getEngineTestCost({ diagScanner: true }), 0);

  assert.equal(BASE_TEA_COST, 3);
  assert.equal(getTeaCost({ teaBoy: false }), 3);
  assert.equal(getTeaCost({ teaBoy: true }), STAFF_TEA_COST);
  assert.ok(STAFF_TEA_COST < BASE_TEA_COST);

  assert.equal(computeInspectCost(10, { expert: false }), 10);
  assert.equal(computeInspectCost(10, { expert: true }), 5);

  assert.equal(computeWashCost(8, {}), 8);
  assert.equal(computeWashCost(8, { mechanic: true }), 6);
  assert.equal(computeWashCost(8, { detailer: true }), 4);
  assert.equal(computeWashCost(8, { mechanic: true, detailer: true }), 3);

  assert.equal(computeDailyRent(20, { accountant: false }), 20);
  assert.equal(computeDailyRent(20, { accountant: true }), 15);

  assert.equal(computeLoanRepay(175, 160, { accountant: false }), 175);
  assert.equal(computeLoanRepay(175, 160, { accountant: true }), 160);
});

test('Bazaar and Myket billing adapters are strictly isolated, packs have unique art, and zero prices are hardcoded', () => {
  assert.equal(BAZAAR_INFO.id, 'bazaar');
  assert.equal(MYKET_INFO.id, 'myket');
  assert.equal(STORE_PRODUCTS.length, 5);

  const bazaarSrc = fs.readFileSync(path.resolve('src/billing/bazaar.js'), 'utf8').toLowerCase();
  const myketSrc = fs.readFileSync(path.resolve('src/billing/myket.js'), 'utf8').toLowerCase();
  const productsSrc = fs.readFileSync(path.resolve('src/billing/products.js'), 'utf8').toLowerCase();
  assert.equal(/myket|ir\.mservices/.test(bazaarSrc), false, 'Myket leaked into bazaar.js');
  assert.equal(/bazaar|poolakey|farsitel/.test(myketSrc), false, 'Bazaar leaked into myket.js');
  assert.equal(/myket|bazaar|poolakey|farsitel|pricelabel|pricetoman/.test(productsSrc), false, 'Store-specific name or price leaked into products.js');

  const publicDir = path.resolve('public');
  for (const p of STORE_PRODUCTS) {
    assert.equal('priceLabel' in p, false);
    assert.equal('priceToman' in p, false);
    const rel = p.image.replace(/^\.\//, '');
    assert.equal(fs.existsSync(path.join(publicDir, rel)), true, `Store pack art missing: ${rel}`);
  }

  const starter = getStoreProduct('starter_pack');
  const proPack = getStoreProduct('dealer_pro_pack');
  const smallCash = getStoreProduct('cash_pack_small');
  assert.ok(starter && starter.oneTime);
  assert.ok(proPack && proPack.oneTime);
  assert.ok(smallCash && !smallCash.oneTime);

  const stateMock = {
    cash: 420,
    reputation: 50,
    staff: { teaBoy: false, diagScanner: false, expert: false },
    billing: { starterPackPurchased: false, purchasedOneTime: [], purchaseHistory: [] }
  };

  const firstBuy = applyStorePurchaseToState(stateMock, starter, 'bazaar', 'ord_1');
  assert.equal(firstBuy.ok, true);
  assert.equal(stateMock.cash, 420 + starter.cashReward);
  assert.equal(stateMock.staff.teaBoy, true);
  assert.equal(stateMock.reputation, 60);
  assert.equal(stateMock.billing.starterPackPurchased, true);
  assert.equal(isOneTimeProductPurchased(stateMock.billing, starter), true);
  assert.equal(isOneTimeProductPurchased(stateMock.billing, proPack), false);

  const duplicateBuy = applyStorePurchaseToState(stateMock, starter, 'bazaar', 'ord_2');
  assert.equal(duplicateBuy.ok, false);

  const proBuy = applyStorePurchaseToState(stateMock, proPack, 'myket', 'ord_3');
  assert.equal(proBuy.ok, true);
  assert.equal(stateMock.staff.diagScanner, true);
  assert.equal(stateMock.staff.expert, true);
  assert.equal(isOneTimeProductPurchased(stateMock.billing, proPack), true);

  const cashBuy = applyStorePurchaseToState(stateMock, smallCash, 'bazaar', 'ord_4');
  assert.equal(cashBuy.ok, true);
  assert.equal(stateMock.cash, 420 + starter.cashReward + proPack.cashReward + smallCash.cashReward);
  assert.equal(stateMock.billing.purchaseHistory.length, 3);
});

test('pickNonRepeating avoids repeating the previous line when alternatives exist', () => {
  const pool = ['خط یک', 'خط دو'];
  for (let i = 0; i < 20; i++) {
    assert.equal(pickNonRepeating(pool, 'خط یک'), 'خط دو');
  }
  assert.equal(pickNonRepeating(['تنها'], 'تنها'), 'تنها');
});

test('filterNonRepeatingCustomers prevents the same character from appearing twice in a row', () => {
  const candidates = [
    { archetype: { id: 'dealer' }, variant: { fileNamePrefix: 'bushehr/lv1/farhad', id: 'farhad' } },
    { archetype: { id: 'stylish' }, variant: { fileNamePrefix: 'bushehr/lv1/sara', id: 'sara' } }
  ];
  assert.equal(getCustomerSpriteKey(candidates[0].variant), 'bushehr/lv1/farhad');
  const next = filterNonRepeatingCustomers(candidates, 'bushehr/lv1/farhad');
  assert.equal(next.length, 1);
  assert.equal(next[0].variant.id, 'sara');
  assert.equal(filterNonRepeatingCustomers([candidates[0]], 'bushehr/lv1/farhad').length, 1);

  const diag = STAFF_UPGRADES.find((u) => u.id === 'diagScanner');
  assert.ok(diag);
  assert.equal(diag.desc.includes('۰ م'), false);

  for (const lv of [1, 2, 3]) {
    const s = createFreshState();
    s.cityId = 'bushehr';
    s.shopLevel = lv;
    let prevKey = getCustomerSpriteKey(s.currentCustomer);
    for (let i = 0; i < 20; i++) {
      const nextCust = spawnCustomer(s);
      const nextKey = getCustomerSpriteKey(nextCust);
      assert.notEqual(nextKey, prevKey, `Lv${lv} repeated character ${nextKey} back-to-back`);
      s.currentCustomer = nextCust;
      prevKey = nextKey;
    }
  }
});

test('multi-city progression uses Ashouri for Bushehr Lv3, supports Bushehr -> Shiraz relocation, and locks upcoming cities', () => {
  const bushehr = getCityById(CITIES, 'bushehr');
  const shiraz = getCityById(CITIES, 'shiraz');
  assert.equal(bushehr.name, 'بوشهر');
  assert.equal(bushehr.neighborhoods.length, 3);
  assert.equal(bushehr.neighborhoods[2].name, 'عاشوری');
  assert.equal(shiraz.name, 'شیراز');
  assert.equal(shiraz.neighborhoods.length, 3);
  assert.equal(getNextCityConfig(CITIES, 'bushehr').id, 'shiraz');
  assert.equal(getNextCityConfig(CITIES, 'shiraz').comingSoon, true);

  const lockedByLevel = canRelocateToNextCity(CITIES, { cityId: 'bushehr', shopLevel: 2, cash: 5000 });
  assert.equal(lockedByLevel.ready, false);
  assert.ok(lockedByLevel.reason.includes('عاشوری'));
  assert.equal(lockedByLevel.reason.includes('بلوار عاشوری'), false);

  const lockedByCash = canRelocateToNextCity(CITIES, { cityId: 'bushehr', shopLevel: 3, cash: 400 });
  assert.equal(lockedByCash.ready, false);

  const readyToMove = canRelocateToNextCity(CITIES, { cityId: 'bushehr', shopLevel: 3, cash: 1500 });
  assert.equal(readyToMove.ready, true);
  assert.equal(readyToMove.nextCity.id, 'shiraz');

  const shirazNext = canRelocateToNextCity(CITIES, { cityId: 'shiraz', shopLevel: 3, cash: 9000 });
  assert.equal(shirazNext.ready, false);
  assert.equal(shirazNext.comingSoon, true);
});

test('every garage parking upgrade unlocks strictly +1 additional slot', () => {
  assert.ok(GARAGE_LEVELS.length >= 4);
  for (let i = 1; i < GARAGE_LEVELS.length; i++) {
    assert.equal(
      GARAGE_LEVELS[i].capacity - GARAGE_LEVELS[i - 1].capacity,
      1,
      `Garage level ${GARAGE_LEVELS[i].level} should add strictly +1 slot`
    );
    assert.ok(GARAGE_LEVELS[i].cost > GARAGE_LEVELS[i - 1].cost);
  }
});

test('achievements evaluation, claimable filtering, garage est-profit, and customer traits work properly', () => {
  assert.ok(ACHIEVEMENTS.length >= 8);
  assert.ok(CUSTOMER_TRAITS.length >= 4);

  const mockState = {
    cash: 1100,
    cityId: 'shiraz',
    reputation: 82,
    claimedAchievements: ['first_buy'],
    stats: { totalBuys: 3, totalSells: 1, totalProfit: 120, bestDealProfit: 90, liarsCaught: 2 }
  };
  const claimable = getClaimableAchievements(ACHIEVEMENTS, mockState);
  const ids = claimable.map((a) => a.id);
  assert.equal(ids.includes('first_buy'), false);
  assert.equal(ids.includes('first_flip'), true);
  assert.equal(ids.includes('billionaire'), true);
  assert.equal(ids.includes('shiraz_branch'), true);
  assert.equal(ids.includes('sharp_eye'), true);

  assert.equal(calculateGarageEstProfit({ paidPrice: 250, spentUpgrades: 20, realValue: 315 }), 45);
  assert.equal(calculateGarageEstProfit({ paidPrice: 300, spentUpgrades: 10, realValue: 290 }), -20);

  const ev = evaluateAchievement(ACHIEVEMENTS.find((a) => a.id === 'billionaire'), { cash: 500 });
  assert.equal(ev.unlocked, false);
  assert.equal(ev.pct, 50);
});

test('all 10 character archetype flags exist with Bushehri & Shirazi dialogues and {name}_{mood}_{flag}.png parsing works', () => {
  assert.equal(CHARACTER_FLAGS.length, 10);
  for (const flag of CHARACTER_FLAGS) {
    assert.ok(ARCHETYPES[flag], `Missing archetype: ${flag}`);
    assert.equal(flag.includes('_'), false, `Flag must be single word without underscore: ${flag}`);
    for (const dialect of ['southern', 'shirazi']) {
      const pack = DIALECT_DIALOGUES[dialect][flag];
      assert.ok(pack?.sellClean?.length >= 2, `Missing ${dialect}/${flag} sellClean`);
      assert.ok(pack?.accept?.length >= 1, `Missing ${dialect}/${flag} accept`);
      assert.ok(pack?.teaCalmed?.length >= 1, `Missing ${dialect}/${flag} teaCalmed`);
    }
  }

  assert.deepEqual(parseCharacterAssetFilename('ali_happy_elder.png'), {
    rawName: 'ali',
    persianName: 'علی',
    mood: 'happy',
    flag: 'elder'
  });
  assert.deepEqual(parseCharacterAssetFilename('hossein_angry_youth.png'), {
    rawName: 'hossein',
    persianName: 'حسین',
    mood: 'angry',
    flag: 'youth'
  });
  assert.deepEqual(parseCharacterAssetFilename('sara_neutral_lady.png'), {
    rawName: 'sara',
    persianName: 'سارا',
    mood: 'neutral',
    flag: 'lady'
  });
  assert.deepEqual(parseCharacterAssetFilename('nazanin_shocked_ladyvip.png'), {
    rawName: 'nazanin',
    persianName: 'نازنین',
    mood: 'shocked',
    flag: 'ladyvip'
  });
  assert.equal(parseCharacterAssetFilename('invalid_name.png'), null);
  assert.equal(transliteratePersianName('mahsa'), 'مهسا');
  assert.equal(transliteratePersianName('hojat'), 'حجت');
  assert.equal(transliteratePersianName('hosein'), 'حسین');
  assert.equal(transliteratePersianName('kazem'), 'کاظم');
  assert.equal(transliteratePersianName('niloofar'), 'نیلوفر');
  assert.equal(transliteratePersianName('ashraf'), 'اشرف');
  assert.equal(transliteratePersianName('babak'), 'بابک');
  assert.equal(transliteratePersianName('mitra'), 'میترا');

  assert.equal(ASSETS.character('ali', 'happy', 'elder'), './assets/characters/ali_happy_elder.png');
  assert.equal(ASSETS.character('bushehr/lv1/farhad', 'angry', 'dealer'), './assets/characters/bushehr/lv1/farhad_angry_dealer.png');
  assert.equal(ASSETS.character('elder', 'happy'), './assets/characters/elder_happy.png');
});

test('every active city and neighborhood defines distinct characters and dialect dialogue packs', () => {
  const activeCities = CITIES.filter((c) => !c.comingSoon);
  assert.equal(activeCities.length, 2);

  for (const city of activeCities) {
    const pack = DIALECT_DIALOGUES[city.dialect];
    assert.ok(pack, `Missing dialect pack: ${city.dialect}`);
    for (const archId of CHARACTER_FLAGS) {
      assert.ok(pack[archId]?.sellClean?.length >= 2, `Missing sellClean for ${city.id}/${archId}`);
      assert.ok(pack[archId]?.accept?.length >= 1, `Missing accept for ${city.id}/${archId}`);
      assert.ok(pack[archId]?.teaCalmed?.length >= 1, `Missing teaCalmed for ${city.id}/${archId}`);
    }

    const seenNeighborhoodNames = new Set();
    for (const hood of city.neighborhoods) {
      assert.ok(hood.name, 'Neighborhood has name');
      assert.equal(seenNeighborhoodNames.has(hood.name), false);
      seenNeighborhoodNames.add(hood.name);
      assert.ok(hood.characters?.elder?.length >= 1);
      assert.ok(hood.characters?.dealer?.length >= 1);
      assert.ok(hood.characters?.youth?.length >= 1);
      assert.ok(hood.characters?.urgent?.length >= 1);
    }
  }

  const bushehr = getCityById(CITIES, 'bushehr');
  assert.equal(Object.keys(bushehr.neighborhoods[0].characters).length, 8);
  assert.equal(Object.keys(bushehr.neighborhoods[1].characters).length, 10);
  assert.equal(Object.keys(bushehr.neighborhoods[2].characters).length, 10);
  assert.equal(bushehr.neighborhoods[0].characters.dealer[0].fileNamePrefix, 'bushehr/lv1/farhad');
  assert.equal(bushehr.neighborhoods[1].characters.ladyvip[0].fileNamePrefix, 'bushehr/lv2/shiva');
  assert.equal(bushehr.neighborhoods[2].characters.vip[0].fileNamePrefix, 'bushehr/lv3/dariush');
});

test('slider risk direction matches buyer vs seller negotiation psychology', () => {
  assert.equal(getSliderRiskMode('sell'), 'low-risky');
  assert.equal(getSliderRiskMode('buy'), 'high-risky');
});

test('loan interest calculation returns exact positive interest', () => {
  assert.equal(computeLoanInterest(LOAN_REPAY, LOAN_AMOUNT), 25);
  assert.equal(computeLoanInterest(100, 150), 0);
});

test('defect pool keeps repaint non-repairable and exposes multiple repairable defects', () => {
  const repaint = DEFECT_POOL.find((d) => d.id === 'repaint');
  const bodywork = DEFECT_POOL.find((d) => d.id === 'bodywork');
  const chassis = DEFECT_POOL.find((d) => d.id === 'chassis');
  const oil = DEFECT_POOL.find((d) => d.id === 'oil');
  const suspension = DEFECT_POOL.find((d) => d.id === 'suspension');
  const ac = DEFECT_POOL.find((d) => d.id === 'ac');
  const repairables = DEFECT_POOL.filter((d) => d.repairable);

  assert.ok(repaint);
  assert.equal(repaint.repairable, false);
  assert.ok(bodywork);
  assert.equal(bodywork.repairable, true);
  assert.ok(bodywork.repairCost > 0);
  assert.ok(suspension && suspension.repairable && suspension.repairCost > 0);
  assert.ok(ac && ac.repairable && ac.repairCost > 0);
  assert.ok(repairables.length >= 4);
  assert.equal(chassis.repairable, false);
  assert.equal(oil.engineClue, true);
});

test('car album records bought and sold models and backfills from existing garage on load', () => {
  const peykan = CAR_MODELS.find((m) => m.id === 'peykan');
  const key = getAlbumEntryKey(peykan);
  let album = recordCarInAlbum({}, { modelId: peykan.id, colorName: peykan.colorName }, 'buy');
  assert.equal(album[key].bought, 1);
  assert.equal(album[key].sold, 0);

  album = recordCarInAlbum(album, { modelId: peykan.id, colorName: peykan.colorName }, 'sell');
  assert.equal(album[key].bought, 1);
  assert.equal(album[key].sold, 1);

  const migrated = normalizeLoadedState({
    cash: 400,
    garage: [{ modelId: 'pride131', colorName: 'سفید' }]
  });
  assert.equal(migrated.album['pride131::سفید'].bought, 1);
});

test('all referenced visual, upgrade, city bg, character PNG, car PNG, icon, newspaper, and BGM assets exist on disk', () => {
  const publicDir = path.resolve('public');
  const moods = ['neutral', 'happy', 'angry', 'shocked'];

  const bgmRel = decodeURIComponent(ASSETS.bgm.replace(/^\.\//, ''));
  assert.equal(fs.existsSync(path.join(publicDir, bgmRel)), true, `BGM missing: ${bgmRel}`);

  for (const city of CITIES) {
    if (city.previewImage) {
      const rel = city.previewImage.replace(/^\.\//, '');
      assert.equal(fs.existsSync(path.join(publicDir, rel)), true, `City preview missing: ${rel}`);
    }
    if (city.comingSoon) continue;
    for (const hood of city.neighborhoods) {
      const bgRel = hood.bg.replace(/^\.\//, '');
      assert.equal(fs.existsSync(path.join(publicDir, bgRel)), true, `Neighborhood bg missing: ${bgRel}`);
      for (const variants of Object.values(hood.characters || {})) {
        for (const sp of variants) {
          for (const mood of moods) {
            const charRel = ASSETS.character(sp.fileNamePrefix || sp.id, mood, sp.flag || null).replace(/^\.\//, '');
            assert.equal(fs.existsSync(path.join(publicDir, charRel)), true, `Character PNG missing: ${charRel}`);
          }
        }
      }
    }
  }

  for (const u of [...STAFF_UPGRADES, ...GARAGE_LEVELS]) {
    const rel = u.image.replace(/^\.\//, '');
    assert.equal(fs.existsSync(path.join(publicDir, rel)), true, `Upgrade image missing: ${rel}`);
  }

  for (const car of CAR_MODELS) {
    const carRel = ASSETS.car(car.id).replace(/^\.\//, '');
    assert.equal(fs.existsSync(path.join(publicDir, carRel)), true, `Car PNG missing: ${carRel}`);
  }

  for (const news of MARKET_NEWS) {
    const newsRel = ASSETS.news(news.id).replace(/^\.\//, '');
    assert.equal(fs.existsSync(path.join(publicDir, newsRel)), true, `Newspaper art missing: ${newsRel}`);
  }

  const expectedIcons = [
    'cash', 'star', 'shop', 'garage', 'news', 'settings',
    'key', 'inspect', 'tea', 'wash', 'repair', 'deal', 'confront', 'shutter', 'desk'
  ];
  for (const name of expectedIcons) {
    const iconRel = ASSETS.icon(name).replace(/^\.\//, '');
    assert.equal(fs.existsSync(path.join(publicDir, iconRel)), true, `Icon missing: ${iconRel}`);
  }
});

test('tutorial has 3 concise steps without ad references', () => {
  assert.equal(TUTORIAL_STEPS.length, 3);
  for (const step of TUTORIAL_STEPS) {
    assert.ok(step.title && step.body);
    assert.equal(step.body.includes('تبلیغ'), false);
  }
});

test('normalizeLoadedState migrates legacy save to Bushehr, strips specialOrder & ad fields, and preserves claimedAchievements', () => {
  const legacy = {
    cash: 500,
    day: 3,
    shopName: '  ستاره  ',
    adInspectsUsedToday: 2,
    specialOrder: { id: 'old' },
    claimedAchievements: ['first_buy'],
    garage: [],
    stats: { totalBuys: 2, totalSells: 1 }
  };
  const migrated = normalizeLoadedState(legacy);
  assert.equal(migrated.cityId, 'bushehr');
  assert.equal(migrated.shopName, 'ستاره');
  assert.equal('adInspectsUsedToday' in migrated, false);
  assert.equal('specialOrder' in migrated, false);
  assert.deepEqual(migrated.claimedAchievements, ['first_buy']);
  assert.equal(migrated.tutorialDone, true);
  assert.equal(migrated.hasStarted, true);
  assert.deepEqual(migrated.staff, {
    teaBoy: false,
    expert: false,
    mechanic: false,
    detailer: false,
    diagScanner: false,
    advertiser: false,
    accountant: false
  });
  assert.deepEqual(migrated.billing, {
    starterPackPurchased: false,
    purchasedOneTime: [],
    purchaseHistory: []
  });

  const freshLegacy = { cash: 420, day: 1, shopName: '', garage: [], stats: { totalBuys: 0, totalSells: 0 } };
  const migratedFresh = normalizeLoadedState(freshLegacy);
  assert.equal(migratedFresh.tutorialDone, false);
  assert.deepEqual(migratedFresh.claimedAchievements, []);
});
