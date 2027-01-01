import { z } from "zod";
import { cartLimits } from "../cart.js";
import { moneySchema } from "./catalogue.js";
import { availabilitySchema, shopperImageSchema } from "./product.js";

// The cart is kept in the browser. The API only says what it would cost right now.

/** What the browser keeps. No price: it would go out of date, and shoppers could edit it. */
export const cartLineSchema = z.object({
  variantId: z.string().max(50),
  quantity: z.number().int().min(1).max(cartLimits.maxQuantity),
});
export type CartLine = z.infer<typeof cartLineSchema>;

// ---- cart.preview

export const cartPreviewInputSchema = z.object({
  lines: cartLineSchema
    .array()
    .max(cartLimits.maxLines)
    // Two lines could each pass the stock check, but not together.
    .refine((lines) => new Set(lines.map(({ variantId }) => variantId)).size === lines.length, {
      message: "Each variant can only be listed once",
    }),
});

/** Why a line cannot be bought as it is. */
export const cartProblemSchema = z.enum(["unavailable", "soldOut", "tooMany", "noPrice"]);
export type CartProblem = z.infer<typeof cartProblemSchema>;

const cartPreviewLineSchema = cartLineSchema.extend({
  /** Null if it is no longer sold in this market. */
  product: z
    .object({
      slug: z.string(),
      name: z.string(),
      /** For example "18K yellow gold · US 6 (AU L½)". Empty if there is nothing to choose. */
      options: z.string(),
      /** The variant's own picture, else the product's. */
      image: shopperImageSchema.nullable(),
      /** How long made to order takes. */
      leadTimeDays: z.number().int(),
      availability: availabilitySchema,
    })
    .nullable(),
  /** In the market's currency. Null if there is no price. */
  unitPrice: moneySchema.nullable(),
  /** Null if there is a problem. The subtotal leaves the line out. */
  lineTotal: moneySchema.nullable(),
  problem: cartProblemSchema.nullable(),
  /** The most that can be bought. Only with `tooMany`, to keep stock numbers private. */
  maxQuantity: z.number().int().nullable(),
});
export type CartPreviewLine = z.infer<typeof cartPreviewLineSchema>;

export const cartPreviewSchema = z.object({
  /** In the order they were sent. */
  lines: cartPreviewLineSchema.array(),
  /** Without delivery. */
  subtotal: moneySchema,
});
export type CartPreview = z.infer<typeof cartPreviewSchema>;
