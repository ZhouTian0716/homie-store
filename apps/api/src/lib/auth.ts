import { CognitoJwtVerifier } from "aws-jwt-verify";
import { FetchError, JwtBaseError } from "aws-jwt-verify/error";
import NodeCache from "node-cache";

export interface AuthUser {
  /** Cognito `sub`: never changes, even if the email does. */
  id: string;
  isAdmin: boolean;
}

function createVerifier() {
  const userPoolId = process.env.COGNITO_USER_POOL_ID;
  const clientId = process.env.COGNITO_CLIENT_ID;
  // No user pool in this environment: nobody can sign in, so every token is refused.
  if (!userPoolId || !clientId) return null;
  return CognitoJwtVerifier.create({ userPoolId, clientId, tokenUse: "access" });
}

let verifier: ReturnType<typeof createVerifier> | undefined;

/** Kept between requests, because it caches Cognito's public keys. */
export function getVerifier() {
  verifier ??= createVerifier();
  return verifier;
}

/** Checks the token's signature, expiry, user pool and app client. Null if it isn't valid. */
export async function getUser(accessToken: string): Promise<AuthUser | null> {
  try {
    const payload = await getVerifier()?.verify(accessToken);
    if (!payload) return null;
    return { id: payload.sub, isAdmin: payload["cognito:groups"]?.includes("admin") ?? false };
  } catch (error) {
    // Failing to reach Cognito is our problem, not a bad token.
    if (error instanceof JwtBaseError && !(error instanceof FetchError)) return null;
    throw error;
  }
}

const activeTokens = new NodeCache({ stdTTL: 60, useClones: false });

/**
 * Asks Cognito whether the user is still signed in. A token alone stays valid for up to an hour,
 * so without this a removed or disabled admin would keep their access until it expires.
 */
export async function isStillSignedIn(accessToken: string): Promise<boolean> {
  if (activeTokens.has(accessToken)) return true;

  const region = process.env.COGNITO_USER_POOL_ID?.split("_")[0];
  const response = await fetch(`https://cognito-idp.${region}.amazonaws.com/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-amz-json-1.1",
      "X-Amz-Target": "AWSCognitoIdentityProviderService.GetUser",
    },
    body: JSON.stringify({ AccessToken: accessToken }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) {
    const body = (await response.json()) as { __type?: string };
    if (body.__type?.endsWith("NotAuthorizedException")) return false;
    throw new Error(`Cognito GetUser failed: ${response.status} ${body.__type}`);
  }

  activeTokens.set(accessToken, true);
  return true;
}
