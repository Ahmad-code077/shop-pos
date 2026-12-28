// Where the shop trades decides which local rules apply. Every region-specific
// branch asks one of these, so adding a market means editing this file rather
// than hunting for `currencyCode === ...` and `vfEnabled` checks.

const SPAIN_CURRENCY = 'EUR';
const INDIA_CURRENCY = 'INR';
const PAKISTAN_CURRENCY = 'PKR';

// Spain wording on customer documents: IVA, the NIF, a simplified-invoice
// title. Follows the shop turning VERI*FACTU on.
const usesSpanishInvoices = (shop) => !!shop?.vfEnabled;

// VERI*FACTU records are produced only for a Spanish (euro) shop that enabled it.
const verifactuActive = (shop) => !!shop?.vfEnabled && shop.currencyCode === SPAIN_CURRENCY;

// UPI payment links and QR codes exist only for rupee shops.
const supportsUpi = (shop) => shop?.currencyCode === INDIA_CURRENCY;

// Customer phone numbers are stored without a country code; add it when the number
// opens a WhatsApp link: 10 digits in an Indian shop, 03XXXXXXXXX in a Pakistani one.
function withCountryPrefix(shop, phone) {
  if (shop?.currencyCode === INDIA_CURRENCY && phone.length === 10) return `91${phone}`;
  if (shop?.currencyCode === PAKISTAN_CURRENCY && /^03\d{9}$/.test(phone)) return `92${phone.slice(1)}`;
  return phone;
}

module.exports = { SPAIN_CURRENCY, usesSpanishInvoices, verifactuActive, supportsUpi, withCountryPrefix };
