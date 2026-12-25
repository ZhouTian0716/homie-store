import { expect, test } from "@playwright/test";
import { App } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { AuthStack } from "../lib/auth-stack";
import type { EnvName } from "../lib/config";

const synth = (envName: EnvName) =>
  Template.fromStack(new AuthStack(new App(), `Test-${envName}`, { envName }));

test.describe("AuthStack", () => {
  test("lets anyone sign up with a verified email, with optional app-based MFA", () => {
    synth("dev").hasResourceProperties("AWS::Cognito::UserPool", {
      AdminCreateUserConfig: { AllowAdminCreateUserOnly: false },
      UsernameAttributes: ["email"],
      AutoVerifiedAttributes: ["email"],
      MfaConfiguration: "OPTIONAL",
      EnabledMfas: ["SOFTWARE_TOKEN_MFA"],
    });
  });

  test("has an admin group, and an app client without a secret", () => {
    const template = synth("dev");
    template.hasResourceProperties("AWS::Cognito::UserPoolGroup", { GroupName: "admin" });
    template.hasResourceProperties("AWS::Cognito::UserPoolClient", {
      ExplicitAuthFlows: ["ALLOW_USER_SRP_AUTH", "ALLOW_REFRESH_TOKEN_AUTH"],
      PreventUserExistenceErrors: "ENABLED",
      WriteAttributes: [
        "address",
        "email",
        "family_name",
        "gender",
        "given_name",
        "locale",
        "phone_number",
        "picture",
      ],
    });
    const [client] = Object.values(template.findResources("AWS::Cognito::UserPoolClient"));
    expect(client?.Properties.GenerateSecret ?? false).toBe(false);
  });

  test("never deletes prod users by accident", () => {
    const [pool] = Object.values(synth("prod").findResources("AWS::Cognito::UserPool"));
    expect(pool?.DeletionPolicy).toBe("Retain");
    expect(pool?.Properties.DeletionProtection).toBe("ACTIVE");
  });
});
