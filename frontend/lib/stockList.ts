import { isLowStock } from "./lowStock.ts";

export interface StockRow {
  name: string;
  category?: string | null;
  rack?: string | null;
  unit?: string | null;
  stock: number;
  reorderPoint?: number | null;
  purchasePrice?: number | null;
  sellingPrice: number;
}

export interface StockFilter {
  /** "" for every category. */
  category: string;
  lowOnly: boolean;
}

export function filterStock<T extends StockRow>(rows: T[], filter: StockFilter, lowFallback: number): T[] {
  return rows.filter((p) => (!filter.category || (p.category ?? "") === filter.category) && (!filter.lowOnly || isLowStock(p, lowFallback)));
}

const byText = (a?: string | null, b?: string | null) => (a ?? "").localeCompare(b ?? "", undefined, { numeric: true, sensitivity: "base" });

/** Category, then rack (unracked items last), then name: the order you walk the shop in when counting. */
export function sortForCount<T extends StockRow>(rows: T[]): T[] {
  const noRack = (p: StockRow) => (p.rack ? 0 : 1);
  return [...rows].sort((a, b) => byText(a.category, b.category) || noRack(a) - noRack(b) || byText(a.rack, b.rack) || byText(a.name, b.name));
}

export function categoriesOf(rows: StockRow[]): string[] {
  return Array.from(new Set(rows.map((p) => p.category).filter((c): c is string => !!c))).sort(byText);
}

const cell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV that Excel opens directly (UTF-8 BOM so Urdu names survive). Cost is left out when the user cannot see it. */
export function stockCsv(rows: StockRow[]): string {
  const withCost = rows.some((p) => typeof p.purchasePrice === "number");
  const header = ["Item", "Category", "Rack", "Unit", "Stock", "Reorder level", ...(withCost ? ["Cost price"] : []), "Sale price", "Stock value (sale)"];
  const lines = rows.map((p) =>
    [p.name, p.category, p.rack, p.unit, p.stock, p.reorderPoint ?? 0, ...(withCost ? [p.purchasePrice ?? ""] : []), p.sellingPrice, Math.round(p.stock * p.sellingPrice * 100) / 100].map(cell).join(",")
  );
  return "\uFEFF" + [header.map(cell).join(","), ...lines].join("\r\n") + "\r\n";
}
