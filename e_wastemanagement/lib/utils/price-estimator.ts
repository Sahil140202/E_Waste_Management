// lib/utils/price-estimator.ts
// Brand multipliers (adjust based on brand reputation and market value)
const brandMultipliers = {
    'Apple': 1.5,
    'Samsung': 1.3,
    'Dell': 1.2,
    'HP': 1.1,
    'Lenovo': 1.1,
    'Sony': 1.2,
    'LG': 1.1,
    'Asus': 1.05,
    'Microsoft': 1.25,
    'Google': 1.3,
    'Generic': 0.8
};

export function estimateEWastePrice(deviceType: string, condition: string, brand: keyof typeof brandMultipliers, model: string): number {
  // Base values for different device types
  const baseValues = {
      Smartphone: 20000,
      Laptop: 25000,
      Tablet: 8000,
      Desktop: 15000,
      'Electrical-Wire': 5000
  };

  // Condition multipliers
  const conditionMultipliers = {
      "Like New": 1.0,
      "Good": 0.7,
      "Fair": 0.5,
      "Poor": 0.3
  };

  // Market trends (adjust based on current market conditions)
  const marketTrendMultiplier = 1.1; // Example: 10% increase due to high demand

  // Calculate base value
  const baseValue = baseValues[deviceType as keyof typeof baseValues] || 12000;

  // Calculate condition multiplier
  const multiplier = conditionMultipliers[condition as keyof typeof conditionMultipliers] || 0.7;

  // Calculate brand multiplier
  const brandMultiplier = brandMultipliers[brand] || 1.0;

  // Calculate initial price
  let calculatedPrice = Math.floor(baseValue * multiplier * brandMultiplier * marketTrendMultiplier);

  // Add some randomness (±15% for more variation)
  const variance = calculatedPrice * 0.15;
  calculatedPrice = calculatedPrice + Math.floor(Math.random() * variance * 2 - variance);

  // Ensure the price is reasonable and not too low
  calculatedPrice = Math.max(calculatedPrice, baseValue * 0.2);

  return calculatedPrice;
}