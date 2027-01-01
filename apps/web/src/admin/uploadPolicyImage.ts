import { policyImageRules, type PolicyImageType } from "@homie/shared/schemas/policy";
import { trpcClient } from "../lib/trpc";
import { checkSize, putFile, shrinkToJpeg } from "./uploadFile";

/** Uploads an image straight to S3 and returns its path. SVGs stay as they are, so they stay sharp. */
export async function uploadPolicyImage(file: File): Promise<string> {
  const contentType: PolicyImageType =
    file.type === "image/svg+xml" ? "image/svg+xml" : "image/jpeg";
  const body =
    contentType === "image/svg+xml"
      ? file
      : await shrinkToJpeg(file, `${file.name} is not a picture.`);
  checkSize(file, body, policyImageRules[contentType].maxBytes);
  const { url, path } = await trpcClient.admin.policies.createImageUpload.mutate({
    contentType,
    bytes: body.size,
  });
  await putFile(url, body, contentType);
  return path;
}
