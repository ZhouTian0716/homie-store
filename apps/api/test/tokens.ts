import { generateKeyPairSync, sign } from "node:crypto";
import { getVerifier } from "../src/lib/auth.js";

const poolId = "ap-southeast-2_Test12345";
export const clientId = "test-client";
const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
export const attacker = generateKeyPairSync("rsa", { modulusLength: 2048 });

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

/** A token as Cognito makes them, signed with our own test key. */
export function createToken(claims: Record<string, unknown> = {}, key = privateKey) {
  const now = Math.floor(Date.now() / 1000);
  const content = `${encode({ alg: "RS256", kid: "key-1" })}.${encode({
    sub: "user-1",
    iss: `https://cognito-idp.ap-southeast-2.amazonaws.com/${poolId}`,
    client_id: clientId,
    token_use: "access",
    iat: now,
    exp: now + 600,
    jti: crypto.randomUUID(),
    "cognito:groups": ["admin"],
    ...claims,
  })}`;
  return `${content}.${sign("sha256", Buffer.from(content), key).toString("base64url")}`;
}

/** Makes the API accept tokens from `createToken`. Call before each test. */
export function trustTestTokens() {
  process.env.COGNITO_USER_POOL_ID = poolId;
  process.env.COGNITO_CLIENT_ID = clientId;
  const jwk = publicKey.export({ format: "jwk" }) as { n: string; e: string };
  getVerifier()?.cacheJwks({
    keys: [{ ...jwk, kty: "RSA", kid: "key-1", alg: "RS256", use: "sig" }],
  });
}
