export interface Pickable {
  barcode?: string | null;
  stock: number;
}

/** True when the cashier can add this product to the cart. */
export function canSell(p: Pickable, allowNegativeStock: boolean): boolean {
  return allowNegativeStock || p.stock > 0;
}

/**
 * Index of the search result that Enter should add: an exact barcode match
 * first, otherwise the highlighted row if sellable, otherwise the first
 * sellable row. -1 when nothing can be added.
 */
export function pickSearchResult<T extends Pickable>(results: T[], query: string, highlighted: number, allowNegativeStock: boolean): number {
  const q = query.trim().toLowerCase();
  const exact = results.findIndex((p) => (p.barcode ?? "").toLowerCase() === q && canSell(p, allowNegativeStock));
  if (exact !== -1) return exact;
  if (results[highlighted] && canSell(results[highlighted], allowNegativeStock)) return highlighted;
  return results.findIndex((p) => canSell(p, allowNegativeStock));
}
