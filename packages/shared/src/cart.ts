// Plain numbers, without Zod, so pages that load first can use them too.

/** Change these here only: the website, the API and the messages all follow. */
export const cartLimits = {
  /** Of one variant. */
  maxQuantity: 10,
  /** Different variants in one cart. */
  maxLines: 30,
};

/** Shoppers see "Only a few left" at this many or fewer. */
export const fewLeftAt = 3;
