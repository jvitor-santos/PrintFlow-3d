export function calculateCosts({
  filament,
  filamentGrams,
  filamentItems,
  filaments = [],
  printer,
  printHours,
  extraCost,
  packagingCost,
  salePrice,
  settings
}) {
  const hours = Math.max(0, Number(printHours) || 0);
  const extra = Math.max(0, Number(extraCost) || 0);
  const packaging = Math.max(0, Number(packagingCost) || 0);
  const price = Math.max(0, Number(salePrice) || 0);

  let totalGrams = 0;
  let filamentCost = 0;

  if (Array.isArray(filamentItems) && filamentItems.length > 0) {
    for (const item of filamentItems) {
      const grams = Math.max(0, Number(item?.grams) || 0);
      totalGrams += grams;
      const matchedFilament =
        filaments.find((f) => f.id === item?.filamentId) ||
        filament ||
        filaments[0] ||
        null;
      const spoolWeight =
        matchedFilament?.spoolWeightGrams > 0 ? matchedFilament.spoolWeightGrams : 1000;
      const spoolPrice =
        matchedFilament?.spoolPrice >= 0 ? matchedFilament.spoolPrice : 110;
      filamentCost += (spoolPrice / spoolWeight) * grams;
    }
  } else {
    totalGrams = Math.max(0, Number(filamentGrams) || 0);
    const spoolWeight = filament?.spoolWeightGrams > 0 ? filament.spoolWeightGrams : 1000;
    const spoolPrice = filament?.spoolPrice >= 0 ? filament.spoolPrice : 110;
    filamentCost = (spoolPrice / spoolWeight) * totalGrams;
  }

  const watts = Math.max(0, Number(printer?.watts ?? settings?.printerWatts) || 0);
  const kwhPrice = Math.max(0, Number(settings?.kwhPrice) || 0);
  const energyCost = (watts / 1000) * hours * kwhPrice;

  const totalCost = filamentCost + energyCost + extra + packaging;
  const profit = price - totalCost;
  const marginPercent = price > 0 ? (profit / price) * 100 : 0;

  return {
    totalGrams,
    filamentCost,
    energyCost,
    extraCost: extra,
    packagingCost: packaging,
    totalCost,
    profit,
    marginPercent
  };
}
