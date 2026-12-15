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
  pickNonRepeating,
  getSliderRiskMode,
  computeLoanInterest,
  getCityById,
  getNextCityConfig,
  canRelocateToNextCity,
  normalizeLoadedState
} from './logic.js';
import {
  ASSETS,
  CAR_MODELS,
  DEFECT_POOL,
  CITIES,
  DIALECT_DIALOGUES,
  STAFF_UPGRADES,
  GARAGE_LEVELS,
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

test('engine test is 1M and tea cost is 3M base (1M with teaBoy)', () => {
  assert.equal(getEngineTestCost(), BASE_ENGINE_TEST_COST);
  assert.equal(BASE_ENGINE_TEST_COST, 1);
  assert.equal(BASE_TEA_COST, 3);
  assert.equal(getTeaCost({ teaBoy: false }), 3);
  assert.equal(getTeaCost({ teaBoy: true }), STAFF_TEA_COST);
  assert.ok(STAFF_TEA_COST < BASE_TEA_COST);
});

test('pickNonRepeating avoids repeating the previous line when alternatives exist', () => {
  const pool = ['خط یک', 'خط دو'];
  for (let i = 0; i < 20; i++) {
    assert.equal(pickNonRepeating(pool, 'خط یک'), 'خط دو');
  }
  assert.equal(pickNonRepeating(['تنها'], 'تنها'), 'تنها');
});

test('multi-city progression supports Bushehr -> Shiraz relocation after level 3 and locks upcoming cities', () => {
  const bushehr = getCityById(CITIES, 'bushehr');
  const shiraz = getCityById(CITIES, 'shiraz');
  assert.equal(bushehr.name, 'بوشهر');
  assert.equal(bushehr.neighborhoods.length, 3);
  assert.equal(shiraz.name, 'شیراز');
  assert.equal(shiraz.neighborhoods.length, 3);
  assert.equal(getNextCityConfig(CITIES, 'bushehr').id, 'shiraz');
  assert.equal(getNextCityConfig(CITIES, 'shiraz').comingSoon, true);

  const lockedByLevel = canRelocateToNextCity(CITIES, { cityId: 'bushehr', shopLevel: 2, cash: 5000 });
  assert.equal(lockedByLevel.ready, false);
  assert.ok(lockedByLevel.reason.includes('عاشوری'));

  const lockedByCash = canRelocateToNextCity(CITIES, { cityId: 'bushehr', shopLevel: 3, cash: 400 });
  assert.equal(lockedByCash.ready, false);

  const readyToMove = canRelocateToNextCity(CITIES, { cityId: 'bushehr', shopLevel: 3, cash: 1500 });
  assert.equal(readyToMove.ready, true);
  assert.equal(readyToMove.nextCity.id, 'shiraz');

  const shirazNext = canRelocateToNextCity(CITIES, { cityId: 'shiraz', shopLevel: 3, cash: 9000 });
  assert.equal(shirazNext.ready, false);
  assert.equal(shirazNext.comingSoon, true);
});

test('every active city and neighborhood defines distinct characters and dialect dialogue packs', () => {
  const activeCities = CITIES.filter((c) => !c.comingSoon);
  assert.equal(activeCities.length, 2);

  for (const city of activeCities) {
    const pack = DIALECT_DIALOGUES[city.dialect];
    assert.ok(pack, `Missing dialect pack: ${city.dialect}`);
    for (const archId of ['elder', 'dealer', 'youth', 'urgent', 'vip']) {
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
});

test('slider risk direction matches buyer vs seller negotiation psychology', () => {
  assert.equal(getSliderRiskMode('sell'), 'low-risky');
  assert.equal(getSliderRiskMode('buy'), 'high-risky');
});

test('loan interest calculation returns exact positive interest', () => {
  assert.equal(computeLoanInterest(LOAN_REPAY, LOAN_AMOUNT), 25);
  assert.equal(computeLoanInterest(100, 150), 0);
});

test('defect pool keeps repaint non-repairable and bodywork PDR repairable', () => {
  const repaint = DEFECT_POOL.find((d) => d.id === 'repaint');
  const bodywork = DEFECT_POOL.find((d) => d.id === 'bodywork');
  const chassis = DEFECT_POOL.find((d) => d.id === 'chassis');
  const oil = DEFECT_POOL.find((d) => d.id === 'oil');

  assert.ok(repaint);
  assert.equal(repaint.repairable, false);
  assert.ok(bodywork);
  assert.equal(bodywork.repairable, true);
  assert.ok(bodywork.repairCost > 0);
  assert.equal(chassis.repairable, false);
  assert.equal(oil.engineClue, true);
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
            const charRel = ASSETS.character(sp.id, mood).replace(/^\.\//, '');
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

test('normalizeLoadedState migrates legacy save to Bushehr and strips obsolete Phase 2 and ad fields', () => {
  const legacy = {
    cash: 500,
    day: 3,
    shopName: '  ستاره  ',
    adInspectsUsedToday: 2,
    specialOrder: { id: 'old' },
    claimedAchievements: ['first_deal'],
    garage: [],
    stats: { totalBuys: 2, totalSells: 1 }
  };
  const migrated = normalizeLoadedState(legacy);
  assert.equal(migrated.cityId, 'bushehr');
  assert.equal(migrated.shopName, 'ستاره');
  assert.equal('adInspectsUsedToday' in migrated, false);
  assert.equal('specialOrder' in migrated, false);
  assert.equal('claimedAchievements' in migrated, false);
  assert.equal(migrated.tutorialDone, true);
  assert.equal(migrated.hasStarted, true);
  assert.deepEqual(migrated.staff, { teaBoy: false, expert: false, mechanic: false });

  const freshLegacy = { cash: 420, day: 1, shopName: '', garage: [], stats: { totalBuys: 0, totalSells: 0 } };
  const migratedFresh = normalizeLoadedState(freshLegacy);
  assert.equal(migratedFresh.tutorialDone, false);
});
