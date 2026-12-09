/**
 * Formats a numeric amount as Indian Rupees using Indian digit grouping
 * (e.g. 1200 -> "₹1,200"). Fees are whole rupees, so no decimals are shown.
 */
export function formatInr(value: number): string {
  const amount = Number.isFinite(value) ? Math.round(value) : 0;
  return `₹${amount.toLocaleString('en-IN')}`;
}
