/**
 * Formats a number as Indian Rupees. Uses the Intl API when available and
 * falls back to a manual grouping for older JS engines.
 */
export const formatCurrency = (amount: number): string => {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
      minimumFractionDigits: Number.isInteger(safe) ? 0 : 2,
    }).format(safe);
  } catch {
    return `₹${safe.toFixed(Number.isInteger(safe) ? 0 : 2)}`;
  }
};

/** Returns just the grouped number without the currency symbol. */
export const formatNumber = (amount: number): string => {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-IN').format(safe);
  } catch {
    return String(safe);
  }
};

/** Discount percentage between mrp and selling price. */
export const discountPercent = (mrp: number, price: number): number => {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
};
