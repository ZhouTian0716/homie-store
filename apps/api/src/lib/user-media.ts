import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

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

const linkSeconds = 5 * 60;

const s3 = new S3Client({
  region: process.env.AWS_REGION ?? "ap-southeast-2",
  // Otherwise upload links include the checksum of an empty file, and S3 refuses the real one.
  requestChecksumCalculation: "WHEN_REQUIRED",
});

function bucket() {
  const name = process.env.USER_MEDIA_BUCKET;
  if (!name) throw new Error("USER_MEDIA_BUCKET is not set");
  return name;
}

interface Upload {
  path: string;
  contentType: string;
  cacheControl: string;
  bytes: number;
}

/** The browser must send exactly these headers and this size: they are part of the signature. */
export function createUploadUrl({ path, contentType, cacheControl, bytes }: Upload) {
  return getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: bucket(),
      Key: path,
      ContentType: contentType,
      CacheControl: cacheControl,
      ContentLength: bytes,
    }),
    {
      expiresIn: linkSeconds,
      signableHeaders: new Set(["host", "content-type", "cache-control", "content-length"]),
    }
  );
}

export async function deleteFile(path: string) {
  await s3.send(new DeleteObjectCommand({ Bucket: bucket(), Key: path }));
}
