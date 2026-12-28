/**
 * One folder per user. Always build paths here, from the `sub` in the checked token: never from
 * input. Anyone may view the picture; everything else is private (infra/lib/media-stack.ts).
 *
 *   users/<sub>/profile/picture.jpg             public
 *   users/<sub>/requests/<requestId>/<fileId>   private (planned: custom design images)
 */
export const userMediaPath = {
  picture: (userId: string) => `users/${userId}/profile/picture.jpg`,
};
