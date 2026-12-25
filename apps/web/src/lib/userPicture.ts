import { userMediaUrl } from "../config/api";

/**
 * Public address of a profile picture, for use anywhere on the site.
 * `path` is the user's Cognito `picture` attribute: users/<sub>/profile/picture.jpg.
 */
export function userPictureUrl(path: string | undefined): string | undefined {
  return path && userMediaUrl ? `${userMediaUrl}/${path}` : undefined;
}
