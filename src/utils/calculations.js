export function calculateCosts({ filament, filamentGrams, printHours, extraCost, salePrice, settings }) {
  const grams = Math.max(0, Number(filamentGrams) || 0);
  const hours = Math.max(0, Number(printHours) || 0);
  const extra = Math.max(0, Number(extraCost) || 0);
  const price = Math.max(0, Number(salePrice) || 0);

  const spoolWeight = filament?.spoolWeightGrams > 0 ? filament.spoolWeightGrams : 1000;
  const spoolPrice = filament?.spoolPrice >= 0 ? filament.spoolPrice : 110;
  const filamentCost = (spoolPrice / spoolWeight) * grams;

  const watts = Math.max(0, Number(settings?.printerWatts) || 0);
  const kwhPrice = Math.max(0, Number(settings?.kwhPrice) || 0);
  const energyCost = (watts / 1000) * hours * kwhPrice;

  const totalCost = filamentCost + energyCost + extra;
  const profit = price - totalCost;
  const marginPercent = price > 0 ? (profit / price) * 100 : 0;

  return {
    filamentCost,
    energyCost,
    extraCost: extra,
    totalCost,
    profit,
    marginPercent
  };
}
