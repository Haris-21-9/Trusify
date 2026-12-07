const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

/**
 * Computes deterministic AI Product Longevity & Market Relevance Prediction.
 */
const computeLongevityPrediction = ({
  category = '',
  price = 0,
  rating = 4.5,
  isFlashSale = false,
  soldCount = 0,
} = {}) => {
  const cat = String(category).toLowerCase();
  let baseMonths = 24;
  let baseScore = 82;
  let tip = 'Store safely and keep original packaging to maximize trade-in value.';

  if (cat.includes('leather') || cat.includes('bag') || cat.includes('fashion')) {
    baseMonths = 42;
    baseScore = 91;
    tip = 'Condition leather every 6 months; retains up to 65% trade-in value after 2 years.';
  } else if (cat.includes('electronic') || cat.includes('audio') || cat.includes('device')) {
    baseMonths = 30;
    baseScore = 85;
    tip = 'Keep firmware updated and avoid battery deep-discharge for peak longevity.';
  } else if (cat.includes('home') || cat.includes('lifestyle')) {
    baseMonths = 36;
    baseScore = 88;
    tip = 'Low obsolescence risk; durable hardware maintains steady market demand.';
  } else if (cat.includes('watch') || cat.includes('jewel')) {
    baseMonths = 48;
    baseScore = 93;
    tip = 'Timeless accessory with strong multi-year relevance and upgrade trade equity.';
  }

  const ratingBoost = rating >= 4.7 ? 5 : rating >= 4.2 ? 2 : rating < 3 ? -12 : 0;
  const volumeBoost = soldCount >= 50 ? 3 : soldCount >= 15 ? 1 : 0;
  const priceBoost = Number(price) >= 5000 ? 2 : 0;
  const score = Math.max(45, Math.min(98, baseScore + ratingBoost + volumeBoost + priceBoost));
  const months = Math.max(6, baseMonths + (rating >= 4.5 ? 4 : rating < 3 ? -6 : 0));

  let trend = 'Sustained';
  if (score >= 90 || (isFlashSale && rating >= 4.5)) trend = 'Rising';
  else if (score < 70) trend = 'Maturing';
  if (rating > 0 && rating < 2.5) trend = 'Phasing Out';

  return {
    longevityScore: score,
    expectedLifespanMonths: months,
    marketRelevanceTrend: trend,
    careAndUpgradeTip: tip,
  };
};

/**
 * Computes real-time AI Trade-In & Upgrade valuation based on category depreciation,
 * physical condition, age in months, and defect notes.
 */
const computeTradeInValuation = ({
  itemTitle = 'Product',
  category = 'General',
  originalPrice = 0,
  condition = 'Good',
  monthsUsed = 6,
  defectsNote = '',
  upgradeTargetPrice = 0,
} = {}) => {
  const basePrice = Math.max(1, Number(originalPrice) || 0);
  const age = Math.max(0, Number(monthsUsed) || 0);
  const cat = String(category).toLowerCase();

  const conditionMultipliers = {
    Mint: 0.72,
    Good: 0.56,
    Fair: 0.38,
    'Needs Repair': 0.22,
  };
  const condMult = conditionMultipliers[condition] ?? 0.5;

  // Monthly depreciation depends on category
  const monthlyDecayRate =
    cat.includes('electronic') || cat.includes('device')
      ? 0.018
      : cat.includes('leather') || cat.includes('watch')
      ? 0.008
      : 0.012;

  const ageFactor = Math.max(0.35, 1 - Math.min(36, age) * monthlyDecayRate);

  const defectText = String(defectsNote || '').toLowerCase();
  const hasSevereDefect =
    defectText.includes('crack') ||
    defectText.includes('broken') ||
    defectText.includes('not working') ||
    defectText.includes('dead');
  const defectPenalty = hasSevereDefect ? 0.8 : defectText.trim() ? 0.92 : 1.0;

  const aiEstimatedValue = round2(
    Math.max(basePrice * 0.1, basePrice * condMult * ageFactor * defectPenalty)
  );
  const upgradeTarget = Math.max(0, Number(upgradeTargetPrice) || 0);
  const netPayableAfterTrade =
    upgradeTarget > 0 ? round2(Math.max(0, upgradeTarget - aiEstimatedValue)) : 0;

  const confidence =
    condition === 'Mint' || condition === 'Good' ? 93 : condition === 'Fair' ? 88 : 82;

  const breakdown = `${itemTitle} (${category}): ${Math.round(condMult * 100)}% condition tier × ${Math.round(
    ageFactor * 100
  )}% age retention (${age} mo)${
    defectPenalty < 1 ? ` × ${Math.round(defectPenalty * 100)}% defect adjustment` : ''
  }`;

  return {
    aiEstimatedValue,
    valuationConfidence: confidence,
    valuationBreakdown: breakdown,
    netPayableAfterTrade,
  };
};

module.exports = {
  computeLongevityPrediction,
  computeTradeInValuation,
};
