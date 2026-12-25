import { expect, test } from "@playwright/test";
import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { AuthStack } from "../lib/auth-stack";
import type { EnvName } from "../lib/config";

function synth(envName: EnvName) {
  // Skips the esbuild step: these tests only check the AWS resources.
  const app = new App({ context: { "aws:cdk:bundling-stacks": [] } });
  return Template.fromStack(new AuthStack(app, `Test-${envName}`, { envName }));
}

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

  test("records activity whenever tokens are issued, and may only update users", () => {
    const template = synth("dev");
    template.hasResourceProperties("AWS::Cognito::UserPool", {
      LambdaConfig: { PreTokenGeneration: Match.anyValue() },
      Schema: Match.arrayWith([Match.objectLike({ Name: "last_active", Mutable: true })]),
    });
    template.hasResourceProperties("AWS::IAM::Policy", {
      PolicyDocument: {
        Statement: [Match.objectLike({ Action: "cognito-idp:AdminUpdateUserAttributes" })],
      },
    });
  });

  test("never deletes prod users by accident", () => {
    const [pool] = Object.values(synth("prod").findResources("AWS::Cognito::UserPool"));
    expect(pool?.DeletionPolicy).toBe("Retain");
    expect(pool?.Properties.DeletionProtection).toBe("ACTIVE");
  });
});
