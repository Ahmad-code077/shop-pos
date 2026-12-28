import type { PaymentMethod } from "./types";

/**
 * Features this shop does not use. They stay in the code and the backend; set a flag to
 * true to bring that menu, settings tab or button back.
 */
export const SHOP_FEATURES = {
  onlineOrders: false,
  customerDisplay: false,
  paymentsSettings: false, // UPI, card terminals, foreign currency, cash drawer
  onlineStores: false,
  emailReports: false,
  branches: false,
  indiaReferenceData: false,
  integrations: false,
  verifactu: false,
  updates: false, // updates come from this shop's own build, not NodeDR's releases
  onlineProductLookup: false, // Open Food Facts lookups need the internet
  tax: false, // GST/tax settings, tax exports and the GST switch in first-time setup
} as const;

/** Payment buttons on the bill screen, in order. Udhaar is shown after these. */
export const PAYMENT_BUTTONS: PaymentMethod[] = ["CASH", "JAZZCASH", "EASYPAISA", "BANK"];

/** Refund options on the sales page. */
export const REFUND_METHODS: PaymentMethod[] = ["CASH", "JAZZCASH", "EASYPAISA", "BANK"];

const HIDDEN_NAV: Record<string, boolean> = {
  "/orders": !SHOP_FEATURES.onlineOrders,
  "/branches": !SHOP_FEATURES.branches,
};
export const navHidden = (href: string) => HIDDEN_NAV[href] ?? false;

const HIDDEN_SETTINGS_TABS: Record<string, boolean> = {
  Payments: !SHOP_FEATURES.paymentsSettings,
  "Tax & Loyalty": !SHOP_FEATURES.tax,
  "Online stores": !SHOP_FEATURES.onlineStores,
  "E-mail reports": !SHOP_FEATURES.emailReports,
  Branches: !SHOP_FEATURES.branches,
  "Reference Data": !SHOP_FEATURES.indiaReferenceData,
  Integrations: !SHOP_FEATURES.integrations,
  "VERI*FACTU": !SHOP_FEATURES.verifactu,
  Updates: !SHOP_FEATURES.updates,
};
export const settingsTabHidden = (tab: string) => HIDDEN_SETTINGS_TABS[tab] ?? false;
