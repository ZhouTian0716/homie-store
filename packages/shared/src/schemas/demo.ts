import { z } from "zod";

/**
 * Defined once, used everywhere: the web form validates with it, the API checks input and output
 * with it, and both sides get their TypeScript types from it.
 */
export const demoItemSchema = z.object({
  name: z.string(),
  price: z.number(),
  description: z.string(),
});
export type DemoItem = z.infer<typeof demoItemSchema>;

export const demoQuoteInputSchema = z.object({
  quantity: z.number().int().min(1).max(100),
});
export type DemoQuoteInput = z.infer<typeof demoQuoteInputSchema>;

export const demoQuoteSchema = z.object({
  quantity: z.number(),
  total: z.number(),
});
