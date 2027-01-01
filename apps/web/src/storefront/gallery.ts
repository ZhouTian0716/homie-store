import type { ProductDetail, ShopperMedia, ShopperVariant } from "@homie/shared/schemas/product";
import { describeVariant } from "./variants";

export interface GalleryItem extends ShopperMedia {
  /** The variant it belongs to. Undefined if all variants share it. */
  variantId?: string;
  /** Says which variant it shows. */
  caption?: string;
}

/** Everything there is to see: what all variants share, then each variant's own. */
export const listGalleryItems = ({ media, options, variants }: ProductDetail): GalleryItem[] => [
  ...media,
  ...variants.flatMap((variant) =>
    variant.media.map((item) => ({
      ...item,
      variantId: variant.variantId,
      caption: describeVariant(options, variant),
    }))
  ),
];

/** Where the gallery starts for a variant: its own cover, else the product's. */
export function findStartIndex(items: GalleryItem[], { variantId }: ShopperVariant) {
  const coverOf = (owner?: string) =>
    items.findIndex((item) => item.isCover && item.variantId === owner);
  const own = coverOf(variantId);
  return Math.max(0, own >= 0 ? own : coverOf());
}
