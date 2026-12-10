// Honest referral calculator: pure functions (tests: tests/calc.test.mjs).

// Marra honest referral calculator: pure functions, no dependencies.
// Preview only (9 Dec 2026). The same module would move to the landing site.
// All money is per order unless named "monthly". Amounts are ex-VAT after
// netPrice(); fees are charged on the price the customer actually pays.

export const DEFAULTS = Object.freeze({
  currency: 'GBP',
  aov: 50,
  pricesIncludeVat: true,
  vatPct: 20,
  productCost: 15,
  postage: 5,
  feePct: 1.5,
  feeFixed: 0.2,
  returnsPct: 5,
  discountType: 'fixed', // 'fixed' | 'percent'
  discount: 5,
  reward: 5,
  redemptionPct: 60,
  referredPerMonth: 10,
  newSharePct: 50,
  monthlyCosts: 11.8, // marra $14.99 converted at an editable rate
});

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

export function normalise(raw = {}) {
  const x = { ...DEFAULTS, ...raw };
  return {
    ...x,
    aov: Math.max(0, num(x.aov)),
    vat: x.pricesIncludeVat ? clamp(num(x.vatPct), 0, 100) / 100 : 0,
    productCost: Math.max(0, num(x.productCost)),
    postage: Math.max(0, num(x.postage)),
    fee: clamp(num(x.feePct), 0, 100) / 100,
    feeFixed: Math.max(0, num(x.feeFixed)),
    returns: clamp(num(x.returnsPct), 0, 100) / 100,
    discount: Math.max(0, num(x.discount)),
    reward: Math.max(0, num(x.reward)),
    redemption: clamp(num(x.redemptionPct), 0, 100) / 100,
    referredPerMonth: Math.max(0, num(x.referredPerMonth)),
    newShare: clamp(num(x.newSharePct), 0, 100) / 100,
    monthlyCosts: Math.max(0, num(x.monthlyCosts)),
  };
}

export function netPrice(price, vat) { return price / (1 + vat); }

// Contribution (profit before overheads) on one order paid at `price`.
export function contribution(price, x) {
  const net = netPrice(price, x.vat);
  const fees = price > 0 ? price * x.fee + x.feeFixed : 0;
  return net - x.productCost - x.postage - fees - net * x.returns;
}

export function discountAmount(x) {
  return x.discountType === 'percent' ? x.aov * clamp(x.discount, 0, 100) / 100 : Math.min(x.discount, x.aov);
}

// Spent credit is treated as lost revenue (cautious). Ex-VAT when prices include VAT.
export function rewardCost(x) { return netPrice(x.reward, x.vat) * x.redemption; }

// Gain per referred order at a given genuinely-new share.
// New orders earn the referred contribution; orders that would have happened
// anyway lose the difference the discount made. Every referred order may cost a reward.
export function gainPerReferred(x, newShare = x.newShare) {
  const cNorm = contribution(x.aov, x);
  const cRef = contribution(x.aov - discountAmount(x), x);
  return newShare * cRef - (1 - newShare) * (cNorm - cRef) - rewardCost(x);
}

export function calculate(raw) {
  const x = normalise(raw);
  const disc = discountAmount(x);
  const cNorm = contribution(x.aov, x);
  const cRef = contribution(x.aov - disc, x);
  const reward = rewardCost(x);
  const gain = gainPerReferred(x);
  const monthly = x.referredPerMonth * gain - x.monthlyCosts;
  const breakEven = gain > 0 ? Math.ceil(x.monthlyCosts / gain) : null;
  const sensitivity = [0.25, 0.5, 0.75].map((s) => ({ newShare: s, gain: gainPerReferred(x, s), monthly: x.referredPerMonth * gainPerReferred(x, s) - x.monthlyCosts }));
  const gainIfAllNew = gainPerReferred(x, 1);

  let verdict;
  if (cRef <= 0) verdict = { level: 'loses', title: 'This offer loses money.', text: 'Each referred order loses money before any reward is paid. Lower the friend discount or skip a referral programme.' };
  else if (gainIfAllNew <= 0) verdict = { level: 'loses', title: 'This offer loses money.', text: 'Even if every referred order were a brand-new sale, the discount and reward cost more than the order earns.' };
  else if (gain <= 0) verdict = { level: 'loses', title: 'Loses money at your estimate.', text: 'At the share of genuinely new orders you entered, each referred order costs more than it earns. A smaller offer may work.' };
  else if (monthly <= 0) verdict = { level: 'marginal', title: "Doesn't cover its costs yet.", text: `Each referred order earns a little, but you'd need about ${breakEven} referred orders a month to cover the monthly costs.` };
  else if (sensitivity[0].gain <= 0) verdict = { level: 'marginal', title: 'Marginal.', text: 'It works only if most referred orders are genuinely new. Start small and check after 60 days.' };
  else verdict = { level: 'worth', title: 'Likely worth trying.', text: 'It pays even if only a quarter of referred orders are genuinely new. Check the real numbers after 60 days.' };

  return {
    inputs: x,
    discount: disc,
    contributionNormal: cNorm,
    contributionReferred: cRef,
    rewardCost: reward,
    referredAfterReward: cRef - reward,
    gainPerReferred: gain,
    monthly,
    breakEven,
    attributedRevenue: x.referredPerMonth * (x.aov - disc),
    sensitivity,
    verdict,
    warnings: [
      cRef <= 0 && 'Each referred order loses money before the reward.',
      x.reward > 0 && reward > cRef && 'The reward costs more than a referred order earns.',
      breakEven !== null && x.referredPerMonth < breakEven && `Expected volume (${x.referredPerMonth}) is below break-even (${breakEven}).`,
    ].filter(Boolean),
  };
}

export const OFFERS = Object.freeze([
  { label: '£5 off, £5 reward', discountType: 'fixed', discount: 5, reward: 5 },
  { label: '£10 off, £10 reward', discountType: 'fixed', discount: 10, reward: 10 },
  { label: '10% off, £10 reward', discountType: 'percent', discount: 10, reward: 10 },
  { label: '15% off, £5 reward', discountType: 'percent', discount: 15, reward: 5 },
]);

export function compareOffers(raw, offers = OFFERS) {
  return offers.map((o) => {
    const r = calculate({ ...raw, ...o });
    return { label: o.label, gain: r.gainPerReferred, breakEven: r.breakEven, level: r.verdict.level };
  });
}

// "What would need to be true". Gain per referred order is linear in the
// genuinely-new share i: gain(i) = i * cNorm - (cNorm - cRef) - reward.
// So the share needed to cover monthly costs at N referred orders is
// i = (F / N + (cNorm - cRef) + reward) / cNorm. Above 1 means impossible.
export function needToBeTrue(raw) {
  const x = normalise(raw);
  const cNorm = contribution(x.aov, x);
  const cRef = contribution(x.aov - discountAmount(x), x);
  const reward = rewardCost(x);
  const perOrderShare = cNorm > 0 ? (cNorm - cRef + reward) / cNorm : null; // ignores monthly costs
  const shareAtVolume = cNorm > 0 && x.referredPerMonth > 0 ? (x.monthlyCosts / x.referredPerMonth + cNorm - cRef + reward) / cNorm : null;
  const gain = gainPerReferred(x);
  const bestCase = cRef - reward; // every referred order genuinely new
  return {
    shareAtVolume, // null when it can't be worked out
    perOrderShare,
    possible: shareAtVolume !== null && shareAtVolume <= 1,
    volumeAtGuess: gain > 0 ? Math.ceil(x.monthlyCosts / gain) : null,
    bestCasePerOrder: bestCase,
    volumeIfAllNew: bestCase > 0 ? Math.ceil(x.monthlyCosts / bestCase) : null,
  };
}

