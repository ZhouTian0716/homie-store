import type { Market, Store } from "../src/db/entities.js";

const seededAt = "2026-12-28T00:00:00.000Z";
const recordFields = { createdAt: seededAt, updatedAt: seededAt, demo: true };

export const markets: Market[] = [
  {
    entityType: "Market",
    marketId: "AU",
    name: { en: "Australia", "zh-CN": "澳大利亚" },
    enabled: true,
    currency: "AUD",
    locales: ["en-AU"],
    defaultLocale: "en-AU",
    taxDisplay: "inclusive",
    paymentProviders: ["stripe"],
    pricing: { mode: "manual" },
    ...recordFields,
  },
  {
    entityType: "Market",
    marketId: "CN",
    name: { en: "China", "zh-CN": "中国" },
    enabled: true,
    currency: "CNY",
    locales: ["zh-CN"],
    defaultLocale: "zh-CN",
    taxDisplay: "inclusive",
    paymentProviders: ["wechatpay", "alipay"],
    pricing: {
      mode: "converted",
      baseCurrency: "AUD",
      rate: "4.62", // the example in Tech Stack §3.1, not today's rate
      rounding: { step: 1000, endWith: -100 }, // up to ¥10, then ¥1 less: ¥5,999
      rateUpdatedAt: seededAt,
    },
    ...recordFields,
  },
];

const allOn = { cart: true, quote: true, customDesign: true };
const allOff = { cart: false, quote: false, customDesign: false };

/** Not registered yet (Business Plan Q17, Q19). */
const business = {
  legalName: null,
  tradingName: "homie-store",
  owners: [],
  registration: null,
  taxId: null,
  address: null,
  email: null,
};

export const stores: Store[] = [
  {
    entityType: "Store",
    storeId: "jewellery",
    status: "active",
    name: { en: "Homie Jewellery", "zh-CN": "Homie 珠宝" },
    subdomain: "jewellery",
    branding: { wordmark: "HOMIE" },
    markets: ["AU", "CN"],
    defaultMarket: "AU",
    buyingOptions: { AU: allOn, CN: allOn },
    business,
    demoMode: true,
    ...recordFields,
  },
  {
    // Planning only: no categories or products, and the API does not serve it.
    entityType: "Store",
    storeId: "pets",
    status: "planned",
    name: { en: "Homie Pets", "zh-CN": "Homie 宠物" },
    subdomain: "pets",
    branding: { wordmark: "HOMIE" },
    markets: ["AU", "CN"],
    defaultMarket: "AU",
    buyingOptions: { AU: allOff, CN: allOff },
    business,
    demoMode: true,
    ...recordFields,
  },
];
