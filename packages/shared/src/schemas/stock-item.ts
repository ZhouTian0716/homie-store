import { z } from "zod";

export const stockItemSchema = z.object({
  sku: z.string(),
  name: z.string(),
  category: z.string(),
  material: z.string(),
  availability: z.enum(["Ready stock", "Made to order"]),
  /** Null for made to order: only ready stock is counted (Business Plan §2.3). */
  quantity: z.number().int().nullable(),
  priceAud: z.number(),
  status: z.enum(["Published", "Draft"]),
});
export type StockItem = z.infer<typeof stockItemSchema>;
