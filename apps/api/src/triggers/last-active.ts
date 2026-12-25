import {
  AdminUpdateUserAttributesCommand,
  CognitoIdentityProviderClient,
} from "@aws-sdk/client-cognito-identity-provider";
import { toIso } from "@homie/shared/dates";
import type { PreTokenGenerationTriggerEvent } from "aws-lambda";
import { logError } from "../lib/log-error.js";

const client = new CognitoIdentityProviderClient({ maxAttempts: 1 });

/**
 * Cognito runs this whenever it issues tokens: at sign-in, and about once an hour while a
 * signed-in user is on the site. Saves the time for the admin user list.
 *
 * Sign-in waits for this, so it must never fail and must be quick.
 */
export async function handler(event: PreTokenGenerationTriggerEvent) {
  try {
    await client.send(
      new AdminUpdateUserAttributesCommand({
        UserPoolId: event.userPoolId,
        Username: event.userName,
        UserAttributes: [{ Name: "custom:last_active", Value: toIso() }],
      }),
      { abortSignal: AbortSignal.timeout(2000) }
    );
  } catch (error) {
    logError(error, undefined);
  }
  return event;
}
