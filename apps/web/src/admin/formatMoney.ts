import type { Money } from "@homie/shared/schemas/catalogue";

const formats = {
  AUD: new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }),
  CNY: new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    maximumFractionDigits: 0,
  }),
};

export const formatMoney = ({ amount, currency }: Money) => formats[currency].format(amount / 100);
