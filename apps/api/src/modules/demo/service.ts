import type { DemoItem, DemoQuoteInput } from "@homie/shared/schemas/demo";

/** Business logic, shared by the tRPC router and the REST route. */
export function getDemoItem(): DemoItem {
  return { name: "demo-data", price: 123, description: "This is a demo data item." };
}

export function quoteDemoItem({ quantity }: DemoQuoteInput) {
  return { quantity, total: getDemoItem().price * quantity };
}
