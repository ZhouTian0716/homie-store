import { queryOptions } from "@tanstack/react-query";
import { Amplify } from "aws-amplify";
import { fetchAuthSession, fetchMFAPreference, signOut, type JWT } from "aws-amplify/auth";
import { auth } from "../config/api";
import { accountQuery, type Account } from "./account";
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

const isAdminToken = ({ payload }: JWT) => {
  const groups = payload["cognito:groups"];
  return Array.isArray(groups) && groups.includes("admin");
};

/** Read from the saved sign-in, so usually without a request. Null for guests. */
export async function getAccount(): Promise<Account | null> {
  const { tokens } = await fetchAuthSession();
  const id = tokens?.accessToken.payload.sub;
  return tokens && id ? { id, isAdmin: isAdminToken(tokens.accessToken) } : null;
}

async function getSession(): Promise<Session | null> {
  const { tokens } = await fetchAuthSession();
  if (!tokens) return null;
  try {
    const { enabled } = await fetchMFAPreference();
    return {
      email: String(tokens.idToken?.payload.email ?? ""),
      isAdmin: isAdminToken(tokens.accessToken),
      hasMfa: enabled?.includes("TOTP") ?? false,
    };
  } catch (error) {
    if (!(error instanceof Error) || error.name !== "NotAuthorizedException") throw error;
    await signOut(); // signed out or disabled in Cognito
    queryClient.setQueryData(accountQuery.queryKey, null);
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
export const refreshSession = () =>
  Promise.all([
    queryClient.invalidateQueries(sessionQuery),
    queryClient.invalidateQueries(accountQuery),
  ]);

export async function logOut() {
  await signOut();
  queryClient.setQueryData(sessionQuery.queryKey, null);
  queryClient.setQueryData(accountQuery.queryKey, null);
  // Don't keep one user's data for the next one.
  const kept: unknown[] = [sessionQuery.queryKey[0], accountQuery.queryKey[0]];
  queryClient.removeQueries({ predicate: ({ queryKey }) => !kept.includes(queryKey[0]) });
}
