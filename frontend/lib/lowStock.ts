/** An item's own reorder level wins; items without one use the shop-wide alert. */
export function isLowStock(p: { stock: number; reorderPoint?: number | null }, fallback: number): boolean {
  const level = p.reorderPoint && p.reorderPoint > 0 ? p.reorderPoint : fallback;
  return p.stock <= level;
}
