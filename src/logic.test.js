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
  normalizeLoadedState
} from './logic.js';
import {
  ASSETS,
  DEFECT_POOL,
  SHOP_LEVELS,
  ARCHETYPES,
  MARKET_NEWS,
  LOAN_AMOUNT,
  LOAN_REPAY,
  TUTORIAL_STEPS
} from './data.js';
import { generateCharacterAppearance, renderCharacterSVG } from './characterRenderer.js';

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

test('cash-only engine test and calming tea costs respect staff upgrades', () => {
  assert.equal(getEngineTestCost(), BASE_ENGINE_TEST_COST);
  assert.equal(BASE_ENGINE_TEST_COST, 1);
  assert.equal(getTeaCost({ teaBoy: false }), BASE_TEA_COST);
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

test('modular character generator produces valid male and female SVG avatars across moods', () => {
  const moods = ['happy', 'neutral', 'angry', 'shocked'];
  for (const archId of Object.keys(ARCHETYPES)) {
    const maleApp = generateCharacterAppearance(archId, 'male');
    const femaleApp = generateCharacterAppearance(archId, 'female');
    assert.equal(maleApp.gender, 'male');
    assert.equal(femaleApp.gender, 'female');
    assert.ok(ARCHETYPES[archId].maleNames.length >= 4);
    assert.ok(ARCHETYPES[archId].femaleNames.length >= 4);

    for (const mood of moods) {
      const mSvg = renderCharacterSVG(maleApp, mood);
      const fSvg = renderCharacterSVG(femaleApp, mood);
      assert.ok(mSvg.includes('<svg') && mSvg.includes('</svg>'));
      assert.ok(fSvg.includes('<svg') && fSvg.includes('</svg>'));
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

  assert.ok(repaint, 'repaint defect exists');
  assert.equal(repaint.repairable, false, 'full repaint cannot be repaired back to factory paint');
  assert.ok(bodywork, 'bodywork PDR defect exists');
  assert.equal(bodywork.repairable, true, 'minor scratches/PDR can be repaired');
  assert.ok(bodywork.repairCost > 0);
  assert.equal(chassis.repairable, false);
  assert.equal(oil.engineClue, true);
});

test('all referenced visual, icon, newspaper, and BGM assets exist on disk', () => {
  const publicDir = path.resolve('public');

  const bgmRel = decodeURIComponent(ASSETS.bgm.replace(/^\.\//, ''));
  assert.equal(fs.existsSync(path.join(publicDir, bgmRel)), true, `BGM missing: ${bgmRel}`);

  for (const level of SHOP_LEVELS) {
    const bgRel = ASSETS.background(level.level).replace(/^\.\//, '');
    assert.equal(fs.existsSync(path.join(publicDir, bgRel)), true, `Background missing: ${bgRel}`);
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

test('normalizeLoadedState migrates legacy save safely and strips obsolete ad fields', () => {
  const legacy = {
    cash: 500,
    day: 3,
    shopName: '  ستاره  ',
    adInspectsUsedToday: 2,
    garage: [],
    stats: { totalBuys: 2, totalSells: 1 }
  };
  const migrated = normalizeLoadedState(legacy);
  assert.equal(migrated.shopName, 'ستاره');
  assert.equal('adInspectsUsedToday' in migrated, false);
  assert.equal(migrated.tutorialDone, true);
  assert.equal(migrated.hasStarted, true);
  assert.deepEqual(migrated.staff, { teaBoy: false, expert: false, mechanic: false });

  const freshLegacy = { cash: 420, day: 1, shopName: '', garage: [], stats: { totalBuys: 0, totalSells: 0 } };
  const migratedFresh = normalizeLoadedState(freshLegacy);
  assert.equal(migratedFresh.tutorialDone, false);
});
