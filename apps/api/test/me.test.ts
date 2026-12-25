import { DeleteObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { expect, test } from "@playwright/test";
import { app } from "../src/app.js";
import { invoke } from "./invoke.js";
import { createToken, trustTestTokens } from "./tokens.js";

const customer = () => createToken({ sub: "user-1", "cognito:groups": undefined });

function call(procedure: string, token?: string, input?: unknown) {
  const body = JSON.stringify(input ?? {});
  return invoke(app, "POST", `/v1/trpc/${procedure}`, {
    body,
    headers: {
      ...(token && { authorization: `Bearer ${token}` }),
      "content-type": "application/json",
      "content-length": String(body.length),
    },
  });
}
const dataOf = <T>(res: { json: unknown }) => (res.json as { result: { data: T } }).result.data;

test.beforeEach(() => {
  trustTestTokens();
  process.env.USER_MEDIA_BUCKET = "test-bucket";
  process.env.AWS_ACCESS_KEY_ID = "test";
  process.env.AWS_SECRET_ACCESS_KEY = "test";
});

test.describe("profile picture", () => {
  test("the upload link is for the user's own folder, one type and one size", async () => {
    const res = await call("me.createPictureUpload", customer(), { bytes: 1234 });
    const { url, path } = dataOf<{ url: string; path: string }>(res);
    expect(path).toBe("users/user-1/profile/picture.jpg");
    const { host, pathname, searchParams } = new URL(url);
    expect(host).toBe("test-bucket.s3.ap-southeast-2.amazonaws.com");
    expect(pathname).toBe(`/${path}`);
    expect(searchParams.get("X-Amz-SignedHeaders")).toBe(
      "cache-control;content-length;content-type;host"
    );
    expect(searchParams.get("X-Amz-Expires")).toBe("300");
    expect(url).not.toContain("checksum");
  });

  test("refuses files that are too big", async () => {
    const res = await call("me.createPictureUpload", customer(), { bytes: 500_001 });
    expect(res.statusCode).toBe(400);
  });

  test("deletes only the user's own picture", async () => {
    const realSend = S3Client.prototype.send;
    const sent: unknown[] = [];
    S3Client.prototype.send = (async (command: unknown) => {
      sent.push(command);
    }) as typeof realSend;
    try {
      expect((await call("me.deletePicture", customer())).statusCode).toBe(200);
    } finally {
      S3Client.prototype.send = realSend;
    }
    expect(sent).toHaveLength(1);
    expect((sent[0] as DeleteObjectCommand).input).toEqual({
      Bucket: "test-bucket",
      Key: "users/user-1/profile/picture.jpg",
    });
  });

  test("needs a signed-in user", async () => {
    expect((await call("me.createPictureUpload", undefined, { bytes: 1 })).statusCode).toBe(401);
    expect((await call("me.deletePicture")).statusCode).toBe(401);
  });
});
