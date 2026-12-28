// Bulk product import from CSV / XLSX — modelled on Rechvix's importer:
//   1. file -> uniform rows (header-keyed)
//   2. every row validated; the report lists EVERY row's outcome (nothing is
//      silently dropped): COMMITTED | VALID (dry run) | ERROR | DUPLICATE
//   3. "Preview" (dryRun) writes nothing; "Import" commits all valid rows in
//      ONE transaction (all-or-nothing, and one write lock = fast)
//   4. duplicates are detected against the database AND earlier rows in the
//      same file, and skipped rather than failed
//   5. lookups (supplier) are auto-created on first use
const { parse } = require('csv-parse/sync');
const { readSheet } = require('read-excel-file/universal');
const prisma = require('./prisma');

const { httpError } = require('./http');
const { assertSafeZip } = require('./zipGuard');
const MAX_ROWS = 5000;

const COLUMNS = [
  'name', 'barcode', 'sku', 'category', 'rack', 'hsn', 'unit', 'purchase_price', 'selling_price', 'tax_rate',
  'stock', 'reorder_point', 'discount_type', 'discount_value', 'track_serial', 'warranty_months',
  'supplier',
];

// The downloadable template: only what a plumbing shop fills in, in that order.
const TEMPLATE_COLUMNS = ['name', 'category', 'unit', 'rack', 'purchase_price', 'selling_price', 'stock', 'reorder_point', 'supplier', 'barcode'];

const SAMPLE_ROWS = [
  { name: 'PPR Pipe 1/2in', category: 'Pipes', unit: 'FT', rack: 'P1', purchase_price: '40', selling_price: '50', stock: '500', reorder_point: '100', supplier: 'Ali Traders' },
  { name: 'PPR Elbow 1/2in', category: 'Fittings', unit: 'PCS', rack: 'A3', purchase_price: '50', selling_price: '80', stock: '200', reorder_point: '50', supplier: 'Ali Traders' },
  { name: 'Ball Valve 1/2in', category: 'Valves', unit: 'PCS', rack: 'B1', purchase_price: '500', selling_price: '650', stock: '10', reorder_point: '3' },
  { name: 'Teflon Tape', category: 'Glue, Tape & Sealants', unit: 'ROL', rack: 'C2', purchase_price: '30', selling_price: '50', stock: '100', reorder_point: '20', barcode: '8964000123456' },
];

// Other headings people use for the same columns, after normKey (also matches the stock-list export).
const HEADER_ALIASES = {
  item: 'name', item_name: 'name', product: 'name', product_name: 'name',
  shelf: 'rack', rack_shelf: 'rack', location: 'rack',
  cost: 'purchase_price', cost_price: 'purchase_price', buy_price: 'purchase_price', purchase: 'purchase_price',
  price: 'selling_price', sale_price: 'selling_price', sell_price: 'selling_price', rate: 'selling_price',
  qty: 'stock', quantity: 'stock', stock_qty: 'stock', opening_stock: 'stock',
  reorder_level: 'reorder_point', reorder_at: 'reorder_point', min_stock: 'reorder_point', minimum_stock: 'reorder_point',
};

// Unit words people type -> the unit codes the product form offers.
const UNIT_ALIASES = {
  PIECE: 'PCS', PIECES: 'PCS', PC: 'PCS', NOS: 'PCS', NO: 'PCS',
  FEET: 'FT', FOOT: 'FT', FEETS: 'FT',
  METER: 'MTR', METERS: 'MTR', METRE: 'MTR', METRES: 'MTR', M: 'MTR',
  SETS: 'SET', PAIR: 'PRS', PAIRS: 'PRS', BOXES: 'BOX', PACK: 'PAC', PACKS: 'PAC', PKT: 'PAC',
  DOZEN: 'DOZ', DOZENS: 'DOZ', BUNDLE: 'BDL', BUNDLES: 'BDL', ROLL: 'ROL', ROLLS: 'ROL',
  KG: 'KGS', KILO: 'KGS', KILOGRAM: 'KGS', KILOGRAMS: 'KGS', LITRE: 'LTR', LITRES: 'LTR', LITER: 'LTR', LITERS: 'LTR', L: 'LTR',
};
const normUnit = (raw) => {
  const u = String(raw || '').trim().toUpperCase();
  return u ? UNIT_ALIASES[u] ?? u : null;
};

// "Selling Price", "selling-price", "SELLING_PRICE" all -> selling_price; "Sale price" -> selling_price
const normKey = (k) => {
  const key = String(k ?? '').trim().toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  return HEADER_ALIASES[key] ?? key;
};

async function parseRows(buffer, format) {
  let matrix;
  if (format === 'xlsx') {
    assertSafeZip(buffer);
    const ab = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
    try {
      matrix = await readSheet(ab);
    } catch {
      throw httpError('Could not read that .xlsx file', 400);
    }
  } else {
    try {
      // BOM stripped; ragged rows tolerated (padded below, reported per row).
      matrix = parse(buffer, { bom: true, relax_column_count: true, skip_empty_lines: true });
    } catch (e) {
      throw httpError(`Could not read that CSV (${e.message})`, 400);
    }
  }
  if (!matrix.length) return [];
  const header = matrix[0].map(normKey);
  if (!header.includes('name') || !header.includes('selling_price')) {
    throw httpError('The first row must be a header containing at least: name, selling_price', 400);
  }
  const rows = [];
  matrix.slice(1).forEach((rec, i) => {
    const fields = {};
    header.forEach((h, c) => {
      if (h) fields[h] = rec[c] == null ? '' : String(rec[c]).trim();
    });
    if (Object.values(fields).every((v) => v === '')) return; // blank spreadsheet row
    rows.push({ number: i + 1, fields });
  });
  if (rows.length > MAX_ROWS) throw httpError(`Too many rows (max ${MAX_ROWS} per file) — split the file`, 413);
  return rows;
}

const num = (raw, label, { min = 0, max = 1e9, int = false } = {}) => {
  if (raw === '' || raw == null) return { ok: true, value: undefined };
  const n = Number(String(raw).replace(/,/g, ''));
  if (!Number.isFinite(n) || n < min || n > max || (int && !Number.isInteger(n))) return { ok: false, error: `${label} "${raw}" is not a valid ${int ? 'whole ' : ''}number` };
  return { ok: true, value: n };
};
const bool = (raw) => /^(1|y|yes|true|on)$/i.test(String(raw || '').trim());

// Internal EAN-13 (prefix 2 = in-store use) for rows with no barcode.
function internalEan13(taken) {
  for (let tries = 0; tries < 50; tries++) {
    const body = '2' + String(Math.floor(Math.random() * 1e11)).padStart(11, '0');
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3);
    const code = body + ((10 - (sum % 10)) % 10);
    if (!taken.has(code)) return code;
  }
  throw new Error('could not generate a free barcode');
}

async function importProducts(buffer, format, { dryRun }) {
  const rows = await parseRows(buffer, format);
  const results = [];
  const push = (row, outcome, message = '') => results.push({ row: row.number, name: row.fields.name || '', outcome, message });

  // Existing keys, loaded once (not one query per row).
  const [prods, suppliers] = await Promise.all([
    prisma.product.findMany({ select: { barcode: true, sku: true, name: true } }),
    prisma.supplier.findMany({ select: { id: true, name: true } }),
  ]);
  const barcodes = new Set(prods.map((p) => p.barcode));
  const skus = new Set(prods.map((p) => p.sku).filter(Boolean));
  const names = new Set(prods.map((p) => p.name.trim().toLowerCase()));
  const supplierId = new Map(suppliers.map((s) => [s.name.trim().toLowerCase(), s.id]));
  const newSuppliers = new Set();
  const toCreate = [];

  for (const row of rows) {
    const f = row.fields;
    const name = f.name;
    if (!name) { push(row, 'ERROR', 'name is required'); continue; }
    if (name.length > 200) { push(row, 'ERROR', 'name is longer than 200 characters'); continue; }
    if (f.selling_price === '') { push(row, 'ERROR', 'selling_price is required'); continue; }

    const sell = num(f.selling_price, 'selling_price');
    const buy = num(f.purchase_price, 'purchase_price');
    const tax = num(f.tax_rate, 'tax_rate', { max: 100 });
    const stock = num(f.stock, 'stock', { max: 1_000_000 });
    const reorder = num(f.reorder_point, 'reorder_point', { max: 1_000_000 });
    const dval = num(f.discount_value, 'discount_value');
    const warranty = num(f.warranty_months, 'warranty_months', { max: 240, int: true });
    const bad = [sell, buy, tax, stock, reorder, dval, warranty].find((x) => !x.ok);
    if (bad) { push(row, 'ERROR', bad.error); continue; }

    const dtype = f.discount_type ? f.discount_type.toLowerCase() : '';
    if (dtype && !['percent', 'amount'].includes(dtype)) { push(row, 'ERROR', 'discount_type must be "percent" or "amount"'); continue; }
    if (dtype === 'percent' && (dval.value || 0) > 100) { push(row, 'ERROR', 'a percent discount cannot exceed 100'); continue; }
    if (dtype === 'amount' && (dval.value || 0) > sell.value) { push(row, 'ERROR', 'a flat discount cannot exceed the selling price'); continue; }
    if (f.unit && f.unit.length > 10) { push(row, 'ERROR', 'unit is longer than 10 characters'); continue; }
    if (f.hsn && f.hsn.length > 20) { push(row, 'ERROR', 'hsn is longer than 20 characters'); continue; }
    if (f.rack && f.rack.length > 40) { push(row, 'ERROR', 'rack is longer than 40 characters'); continue; }

    // Duplicates: a barcode/SKU already in the DB or earlier in this file.
    let barcode = f.barcode ?? ''; // the column is optional; a missing one means "make one"
    if (barcode) {
      if (barcodes.has(barcode)) { push(row, 'DUPLICATE', `barcode ${barcode} already exists`); continue; }
    } else if (names.has(name.toLowerCase())) {
      push(row, 'DUPLICATE', `a product named "${name}" already exists`);
      continue;
    }
    if (f.sku) {
      if (f.sku.length > 64) { push(row, 'ERROR', 'sku is longer than 64 characters'); continue; }
      if (skus.has(f.sku)) { push(row, 'ERROR', `sku ${f.sku} is already used by another product`); continue; }
    }
    if (barcode.length > 64) { push(row, 'ERROR', 'barcode is longer than 64 characters'); continue; }

    // IMEI / serial tracking is a per-product flag only — the numbers themselves
    // are captured when the unit is sold, never imported into stock.
    const track = bool(f.track_serial);
    if (f.serials) { push(row, 'ERROR', 'IMEI / serial numbers are entered at the moment of sale, not imported — remove the serials column'); continue; }

    // Row is good — claim its keys so later rows in the file collide with it.
    const notes = [];
    if (!barcode) {
      barcode = internalEan13(barcodes);
      notes.push(`barcode generated: ${barcode}`);
    }
    barcodes.add(barcode);
    names.add(name.toLowerCase());
    if (f.sku) skus.add(f.sku);
    let sid = null;
    if (f.supplier) {
      const key = f.supplier.toLowerCase();
      if (!supplierId.has(key)) newSuppliers.add(f.supplier);
      sid = key;
    }
    toCreate.push({
      row,
      data: {
        barcode, sku: f.sku || null, name, category: f.category || null, rack: f.rack || null, hsn: f.hsn || null, unit: normUnit(f.unit),
        purchasePrice: buy.value ?? 0, sellingPrice: sell.value, taxRate: tax.value ?? 0,
        discountType: dtype || null, discountValue: dtype ? dval.value ?? 0 : 0,
        stock: stock.value ?? 0, reorderPoint: reorder.value ?? 0,
        trackSerial: track, warrantyMonths: warranty.value ?? 0,
      },
      supplierKey: sid, notes,
    });
    push(row, dryRun ? 'VALID' : 'COMMITTED', notes.join('; '));
  }

  if (!dryRun && toCreate.length > 0) {
    await prisma.$transaction(
      async (tx) => {
        for (const name of newSuppliers) {
          const s = await tx.supplier.create({ data: { name } });
          supplierId.set(name.toLowerCase(), s.id);
        }
        for (const item of toCreate) {
          const p = await tx.product.create({ data: { ...item.data, supplierId: item.supplierKey ? supplierId.get(item.supplierKey) : null } });
        }
      },
      { timeout: 120000, maxWait: 10000 }
    );
  }

  results.sort((a, b) => a.row - b.row);
  const count = (o) => results.filter((r) => r.outcome === o).length;
  return {
    dryRun,
    total: results.length,
    committed: count('COMMITTED'),
    valid: count('VALID'),
    errors: count('ERROR'),
    duplicates: count('DUPLICATE'),
    results,
  };
}

const csvCell = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
function sampleCsv() {
  const lines = [TEMPLATE_COLUMNS.join(',')];
  for (const r of SAMPLE_ROWS) lines.push(TEMPLATE_COLUMNS.map((c) => csvCell(r[c] ?? '')).join(','));
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

module.exports = { importProducts, sampleCsv, COLUMNS, internalEan13 };
