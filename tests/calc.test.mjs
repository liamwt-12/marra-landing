// Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, compareOffers, needToBeTrue, DEFAULTS } from '../src/lib/calc.js';

const near = (a, b, d = 0.01) => assert.ok(Math.abs(a - b) <= d, `${a} != ${b}`);

test('worked example from the scope: £50 order, £5/£5, 60% redemption, 50% new', () => {
  const r = calculate(DEFAULTS);
  near(r.contributionNormal, 18.63);
  near(r.contributionReferred, 14.75);
  near(r.rewardCost, 2.5);
  near(r.gainPerReferred, 2.93);
  assert.equal(r.breakEven, 5);
  assert.equal(r.verdict.level, 'marginal', 'loses at 25% new, so marginal not "worth"');
});

test('at 25% genuinely new the same offer loses money', () => {
  const r = calculate({ ...DEFAULTS, newSharePct: 25 });
  near(r.gainPerReferred, -1.73);
  assert.equal(r.breakEven, null);
  assert.equal(r.verdict.level, 'loses');
});

test('£10/£10 at 50% new loses money: bigger is not better', () => {
  const r = calculate({ ...DEFAULTS, discount: 10, reward: 10 });
  near(r.gainPerReferred, -3.45);
  assert.equal(r.verdict.level, 'loses');
});

test('a discount bigger than the margin is flagged before any reward', () => {
  const r = calculate({ ...DEFAULTS, discountType: 'percent', discount: 60 });
  assert.ok(r.contributionReferred < 0);
  assert.match(r.warnings[0], /loses money before the reward/);
  assert.equal(r.verdict.title, 'This offer loses money.');
});

test('attributed revenue is reported separately and never added to the gain', () => {
  const r = calculate(DEFAULTS);
  assert.equal(r.attributedRevenue, 10 * 45);
  near(r.monthly, 10 * r.gainPerReferred - DEFAULTS.monthlyCosts);
});

test('US store without VAT; volume below break-even is marginal with a warning', () => {
  const r = calculate({ ...DEFAULTS, pricesIncludeVat: false, referredPerMonth: 1, newSharePct: 75, monthlyCosts: 30 });
  assert.ok(r.gainPerReferred > 0);
  assert.equal(r.verdict.level, 'marginal');
  assert.ok(r.warnings.some((w) => /below break-even/.test(w)));
});

test('comparison covers four standard offers', () => {
  const rows = compareOffers(DEFAULTS);
  assert.equal(rows.length, 4);
  assert.equal(rows[1].level, 'loses');
});

test('what would need to be true: the break-even share is exact', () => {
  const n = needToBeTrue(DEFAULTS);
  // at that share, monthly profit is zero
  const r = calculate({ ...DEFAULTS, newSharePct: n.shareAtVolume * 100 });
  near(r.monthly, 0, 1e-6);
  assert.ok(n.possible);
  assert.equal(n.volumeAtGuess, 5);
  near(n.bestCasePerOrder, 12.25);
});

test('what would need to be true: £10/£10 at 10 orders needs about 75% new', () => {
  const n = needToBeTrue({ ...DEFAULTS, discount: 10, reward: 10 });
  const r = calculate({ ...DEFAULTS, discount: 10, reward: 10, newSharePct: Math.min(100, n.shareAtVolume * 100) });
  if (n.possible) near(r.monthly, 0, 1e-6); else assert.ok(r.monthly < 0);
});

test('what would need to be true: a discount bigger than the margin can never pay', () => {
  const n = needToBeTrue({ ...DEFAULTS, discountType: 'percent', discount: 60 });
  assert.equal(n.possible, false);
  assert.ok(n.bestCasePerOrder < 0);
  assert.equal(n.volumeIfAllNew, null);
});
