import type { ShopperVariant } from "@homie/shared/schemas/product";
import { useState } from "react";
import { maxQuantity, pickDefaultVariant } from "./variants";

interface Choice {
  variantId: string;
  quantity: number;
}

/** One chosen variant. The quantity is 0 if it is sold out. */
export interface SelectedLine {
  variant: ShopperVariant;
  quantity: number;
}

/**
 * The variants a shopper chose on a product page, each once. The option buttons change the current
 * one, and the others are kept as they are.
 */
export function useSelection(variants: ShopperVariant[]) {
  const [kept, setKept] = useState<Choice[]>([]);
  const [draft, setDraft] = useState<Partial<Choice>>({});

  const current =
    variants.find(({ variantId }) => variantId === draft.variantId) ?? pickDefaultVariant(variants);
  const currentId = current?.variantId;

  // In the order of the product, so lines stay in place when another one becomes the current one.
  const lines = variants.flatMap((variant): SelectedLine[] => {
    const { variantId } = variant;
    // On the way to another combination, the current variant can be one that is already kept.
    const choice = kept.find((item) => item.variantId === variantId);
    if (!choice && variantId !== currentId) return [];
    const wanted = (choice ?? draft).quantity ?? 1;
    return [{ variant, quantity: Math.min(wanted, maxQuantity(variant)) }];
  });
  const next = variants.find(
    (variant) => maxQuantity(variant) > 0 && !lines.some((line) => line.variant === variant)
  );

  /** Everything worth keeping except one variant. Sold-out ones are dropped. */
  const choicesWithout = (excludedId: string) =>
    lines
      .filter(({ variant, quantity }) => quantity > 0 && variant.variantId !== excludedId)
      .map(({ variant, quantity }) => ({ variantId: variant.variantId, quantity }));

  const edit = (variantId: string) => {
    const line = lines.find(({ variant }) => variant.variantId === variantId);
    setKept(choicesWithout(variantId));
    setDraft({ variantId, quantity: line?.quantity ?? 1 });
  };

  return {
    current,
    lines,
    /** Changes the current line to another variant. */
    choose: (variantId: string) => setDraft({ ...draft, variantId }),
    setQuantity: (quantity: number) =>
      kept.some(({ variantId }) => variantId === currentId)
        ? setKept(kept.map((item) => (item.variantId === currentId ? { ...item, quantity } : item)))
        : setDraft({ variantId: currentId, quantity }),
    /** Makes a line the current one. */
    edit,
    /** Adds a line for the next variant in stock. Undefined if there is none left. */
    addAnother: next && (() => edit(next.variantId)),
    remove: (variantId: string) => {
      const rest = choicesWithout(variantId);
      if (variantId !== currentId) return setKept(kept.filter((i) => i.variantId !== variantId));
      setKept(rest.slice(0, -1));
      setDraft(rest.at(-1) ?? {});
    },
  };
}
