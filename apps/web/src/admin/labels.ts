import type { PolicyType } from "@homie/shared/schemas/policy";
import type { AdminProduct, AdminVariant } from "@homie/shared/schemas/product";

export const statusLabels: Record<AdminProduct["status"], string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

export const fulfilmentLabels: Record<AdminVariant["fulfilment"], string> = {
  stock: "Ready stock",
  madeToOrder: "Made to order",
};

export const policyLabels: Record<PolicyType, string> = {
  privacy: "Privacy policy",
  terms: "Terms of sale",
};
