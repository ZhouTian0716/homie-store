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
