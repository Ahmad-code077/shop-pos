// Stored as plain strings on Invoice.paymentMethod; UPI and CARD stay valid for older bills.
const PAYMENT_METHODS = ['CASH', 'JAZZCASH', 'EASYPAISA', 'BANK', 'UPI', 'CARD'];

const LABELS = { CASH: 'Cash', JAZZCASH: 'JazzCash', EASYPAISA: 'Easypaisa', BANK: 'Bank transfer', UPI: 'UPI', CARD: 'Card', DUE_ADJUST: 'Adjusted against due', CREDIT: 'Store credit' };

const paymentLabel = (method) => LABELS[method] ?? method;

module.exports = { PAYMENT_METHODS, paymentLabel };
