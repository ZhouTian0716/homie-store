import { queryOptions } from "@tanstack/react-query";
import { Amplify } from "aws-amplify";
import { fetchAuthSession, fetchMFAPreference, signOut } from "aws-amplify/auth";
import { auth } from "../config/api";
import { queryClient } from "./queryClient";

if (auth) {
  Amplify.configure({
    Auth: { Cognito: { userPoolId: auth.userPoolId, userPoolClientId: auth.clientId } },
  });
}

export interface Session {
  email: string;
  /** Only decides what to show. The API checks access itself. */
  isAdmin: boolean;
  hasMfa: boolean;
}

/** Refreshed automatically when it is about to expire. */
export async function getAccessToken(): Promise<string | undefined> {
  if (!auth) return undefined;
  const { tokens } = await fetchAuthSession();
  return tokens?.accessToken.toString();
}

async function getSession(): Promise<Session | null> {
  const { tokens } = await fetchAuthSession();
  if (!tokens) return null;
  const groups = tokens.accessToken.payload["cognito:groups"];
  try {
    const { enabled } = await fetchMFAPreference();
    return {
      email: String(tokens.idToken?.payload.email ?? ""),
      isAdmin: Array.isArray(groups) && groups.includes("admin"),
      hasMfa: enabled?.includes("TOTP") ?? false,
    };
  } catch (error) {
    if (!(error instanceof Error) || error.name !== "NotAuthorizedException") throw error;
    await signOut(); // signed out or disabled in Cognito
    return null;
  }
}

/** The signed-in user, or null. */
export const sessionQuery = queryOptions({
  queryKey: ["session"],
  queryFn: getSession,
  staleTime: Infinity,
  retry: false,
});

/** Call after anything that changes who is signed in. */
export const refreshSession = () => queryClient.invalidateQueries(sessionQuery);

export async function logOut() {
  await signOut();
  queryClient.setQueryData(sessionQuery.queryKey, null);
  // Don't keep one user's data for the next one.
  queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== "session" });
}
