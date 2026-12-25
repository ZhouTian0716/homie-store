import {
  CognitoIdentityProviderClient,
  type AdminUpdateUserAttributesCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { expect } from "@playwright/test";
import type { PreTokenGenerationTriggerEvent } from "aws-lambda";
import { handler } from "../src/triggers/last-active.js";
import { test } from "./console.js";

const event = {
  triggerSource: "TokenGeneration_RefreshTokens",
  userPoolId: "pool-1",
  userName: "user-1",
} as PreTokenGenerationTriggerEvent;

const realSend = CognitoIdentityProviderClient.prototype.send;
const mockSend = (send: (command: AdminUpdateUserAttributesCommand) => Promise<unknown>) => {
  CognitoIdentityProviderClient.prototype.send = send as unknown as typeof realSend;
};
test.afterEach(() => {
  CognitoIdentityProviderClient.prototype.send = realSend;
});

test.describe("last active trigger", () => {
  test("saves the current time on the user", async () => {
    const inputs: AdminUpdateUserAttributesCommand["input"][] = [];
    mockSend(async ({ input }) => inputs.push(input));
    expect(await handler(event)).toBe(event);
    expect(inputs).toHaveLength(1);
    expect(inputs[0]).toMatchObject({ UserPoolId: "pool-1", Username: "user-1" });
    const [attribute] = inputs[0]?.UserAttributes ?? [];
    expect(attribute?.Name).toBe("custom:last_active");
    expect(Date.now() - Date.parse(attribute?.Value ?? "")).toBeLessThan(5000);
  });

  test("never stops a sign-in when saving fails", async ({ logged }) => {
    mockSend(async () => {
      throw new Error("Cognito is busy");
    });
    expect(await handler(event)).toBe(event);
    expect(logged.error[0]).toContain("Cognito is busy");
  });
});
