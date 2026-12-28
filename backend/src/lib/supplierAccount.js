const r2 = (n) => Math.round(n * 100) / 100;

/** Amount owed per supplier id: bills minus payments. Negative means an advance paid. */
async function supplierBalances(db) {
  const rows = await db.supplierEntry.groupBy({ by: ['supplierId', 'type'], _sum: { amount: true } });
  const owed = new Map();
  for (const r of rows) {
    const sign = r.type === 'BILL' ? 1 : -1;
    owed.set(r.supplierId, r2((owed.get(r.supplierId) ?? 0) + sign * (r._sum.amount ?? 0)));
  }
  return owed;
}

/** Entries oldest first, each with the balance after it. */
function withRunningBalance(entries) {
  let balance = 0;
  return [...entries]
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt) || a.id - b.id)
    .map((e) => {
      balance = r2(balance + (e.type === 'BILL' ? e.amount : -e.amount));
      return { ...e, balance };
    });
}

/** Value of goods received on a purchase order: what the supplier will bill for. */
const receivedValue = (lines) => r2(lines.reduce((sum, l) => sum + l.quantity * l.unitCost, 0));

module.exports = { supplierBalances, withRunningBalance, receivedValue };
