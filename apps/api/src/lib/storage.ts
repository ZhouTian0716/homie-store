import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const linkSeconds = 5 * 60;

const s3 = new S3Client({
  region: process.env.AWS_REGION ?? "ap-southeast-2",
  // Otherwise upload links include the checksum of an empty file, and S3 refuses the real one.
  requestChecksumCalculation: "WHEN_REQUIRED",
});

/** Environment variables that hold a bucket name (infra/lib/api-stack.ts). */
type Bucket = "USER_MEDIA_BUCKET" | "PRODUCT_MEDIA_BUCKET";

function nameOf(bucket: Bucket) {
  const name = process.env[bucket];
  if (!name) throw new Error(`${bucket} is not set`);
  return name;
}

interface Upload {
  bucket: Bucket;
  path: string;
  contentType: string;
  cacheControl: string;
  bytes: number;
}

/** The browser must send exactly these headers and this size: they are part of the signature. */
export function createUploadUrl({ bucket, path, contentType, cacheControl, bytes }: Upload) {
  return getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: nameOf(bucket),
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

export async function deleteFile(bucket: Bucket, path: string) {
  await s3.send(new DeleteObjectCommand({ Bucket: nameOf(bucket), Key: path }));
}
