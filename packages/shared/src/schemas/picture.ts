import { z } from "zod";

/** The website shrinks every picture to a small square JPEG before uploading it. */
export const pictureType = "image/jpeg";
/** Browsers check for a newer picture each time, because a new one replaces the old file. */
export const pictureCacheControl = "no-cache";
export const pictureMaxBytes = 500_000;

export const pictureUploadInputSchema = z.object({
  /** Exact size of the file. S3 refuses an upload of any other size. */
  bytes: z.number().int().min(1).max(pictureMaxBytes),
});

export const pictureUploadSchema = z.object({
  /** Send the file here with PUT. Works for a few minutes. */
  url: z.url(),
  /** Save this in the user's Cognito `picture` attribute after the upload. */
  path: z.string(),
});
