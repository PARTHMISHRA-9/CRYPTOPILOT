export interface AIAdvice {
  score: number;
  riskRating: 'High' | 'Moderate' | 'Optimized';
  riskColor: string;
  recommendations: string[];
}

export const generateAIAdvice = (
  holdings: {
    name: string;
    symbol: string;
    value: number;
  }[]
): AIAdvice => {
  const totalHoldings = holdings.length;
  
  if (totalHoldings === 0) {
    return {
      score: 0,
      riskRating: 'High',
      riskColor: 'text-danger bg-danger/10 border-danger/20',
      recommendations: [
        'custody Ledger Empty: Record transaction holdings in the Portfolio tab to allow the AI advisor to map metrics.',
        'Diversification strategy unavailable without active balances.'
      ]
    };
  }

  const totalValue = holdings.reduce((sum, h) => sum + h.value, 0);

  if (totalValue === 0) {
    return {
      score: 10,
      riskRating: 'High',
      riskColor: 'text-danger bg-danger/10 border-danger/20',
      recommendations: [
        'Asset valuations are zero. Sync your database ledger or update active market rates to compile weight parameters.'
      ]
    };
  }

  // Calculate weights
  const holdingsWithWeights = holdings.map((h) => ({
    ...h,
    weight: (h.value / totalValue) * 100,
  }));

  // Analyze stablecoins (USDT, USDC, DAI, BUSD)
  const stablecoinSymbols = ['USDT', 'USDC', 'DAI', 'BUSD'];
  const stablecoinWeight = holdingsWithWeights
    .filter((h) => stablecoinSymbols.includes(h.symbol.toUpperCase()))
    .reduce((sum, h) => sum + h.weight, 0);

  // Heuristic Score Calculations
  let score = 100;

  // Deduct for low asset counts
  if (totalHoldings === 1) {
    score -= 30;
  } else if (totalHoldings === 2) {
    score -= 15;
  }

  // Deduct for high concentration
  const maxConcentrationAsset = holdingsWithWeights.reduce(
    (max, h) => (h.weight > max.weight ? h : max),
    holdingsWithWeights[0]
  );

  if (maxConcentrationAsset.weight > 70) {
    score -= 25;
  } else if (maxConcentrationAsset.weight > 50) {
    score -= 15;
  }

  // Deduct for low stablecoin buffer
  if (stablecoinWeight < 10) {
    score -= 15;
  } else if (stablecoinWeight < 20) {
    score -= 5;
  }

  // Bound score
  score = Math.max(10, Math.min(100, score));

  // Determine Risk Rating
  let riskRating: 'High' | 'Moderate' | 'Optimized' = 'Optimized';
  let riskColor = 'text-success bg-success/10 border-success/20 shadow-glow-success';

  if (score < 45 || maxConcentrationAsset.weight > 75) {
    riskRating = 'High';
    riskColor = 'text-danger bg-danger/10 border-danger/20 shadow-glow-danger';
  } else if (score < 75) {
    riskRating = 'Moderate';
    riskColor = 'text-amber-400 bg-amber-500/10 border-amber-500/20';
  }

  // Generate Recommendations
  const recommendations: string[] = [];

  // 1. Concentration Advice
  if (maxConcentrationAsset.weight > 50) {
    recommendations.push(
      `Extreme Concentration: ${maxConcentrationAsset.name} represents ${maxConcentrationAsset.weight.toFixed(1)}% of your total capital. Consider trimming exposure to diversify risk.`
    );
  }

  // 2. Count Advice
  if (totalHoldings < 3) {
    recommendations.push(
      `Under-diversified Ledger: You are only holding ${totalHoldings} assets. Spreading capital across 3 to 5 uncorrelated assets reduces vulnerability to single-network collapses.`
    );
  }

  // 3. Stablecoin Buffer Advice
  if (stablecoinWeight < 15) {
    recommendations.push(
      `Defensive Stable Buffer: Your USD stablecoin allocation is ${stablecoinWeight.toFixed(1)}%. Maintaining a 15-20% cash reserve secures liquid purchasing power to acquire major dips.`
    );
  }

  // 4. Fallback positive advice
  if (score >= 75 && recommendations.length === 0) {
    recommendations.push(
      'Balanced Allocation: Weight percentages are aligned with standard risk management parameters. Continue logging alerts and monitor monthly metrics.'
    );
  } else if (score >= 75) {
    recommendations.push(
      'Healthy baseline weights detected. Small rebalances will further optimize risk boundaries.'
    );
  }

  return {
    score,
    riskRating,
    riskColor,
    recommendations,
  };
};
