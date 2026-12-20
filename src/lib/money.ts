/** Formats a whole-kyat amount for display, e.g. 5000 -> "5,000 Ks". */
export function formatKyat(amount: number): string {
  return `${amount.toLocaleString()} Ks`;
}
