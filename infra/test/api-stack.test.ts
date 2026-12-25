import { expect, test } from "@playwright/test";
import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { ApiStack } from "../lib/api-stack";
import type { EnvName } from "../lib/config";

function synth(envName: EnvName) {
  // Skips the esbuild step: these tests only check the AWS resources.
  const app = new App({ context: { "aws:cdk:bundling-stacks": [] } });
  const stack = new ApiStack(app, `Test-${envName}`, {
    envName,
    env: { account: "123456789012", region: "ap-southeast-2" },
  });
  return Template.fromStack(stack);
}

test.describe("ApiStack", () => {
  test("sends every request to one Node 22 Lambda", () => {
    const template = synth("dev");
    template.resourceCountIs("AWS::Lambda::Function", 1);
    template.hasResourceProperties("AWS::Lambda::Function", { Runtime: "nodejs22.x" });
    template.resourceCountIs("AWS::ApiGatewayV2::Route", 1);
    template.hasResourceProperties("AWS::ApiGatewayV2::Route", { RouteKey: "$default" });
    template.hasResourceProperties("AWS::ApiGatewayV2::Integration", {
      PayloadFormatVersion: "2.0",
    });
  });

  test("allows only our own sites to call it from a browser", () => {
    synth("dev").hasResourceProperties("AWS::ApiGatewayV2::Api", {
      CorsConfiguration: Match.objectLike({
        AllowOrigins: ["https://d368pbbt06kv8d.cloudfront.net", "http://localhost:5173"],
      }),
    });
    synth("prod").hasResourceProperties("AWS::ApiGatewayV2::Api", {
      CorsConfiguration: Match.objectLike({
        AllowOrigins: ["https://dpbx60880bms7.cloudfront.net"],
      }),
    });
  });

  test("expires logs, and keeps the prod log group if the stack is deleted", () => {
    const dev = synth("dev").findResources("AWS::Logs::LogGroup");
    const prod = synth("prod").findResources("AWS::Logs::LogGroup");
    expect(Object.values(dev)[0]).toMatchObject({
      DeletionPolicy: "Delete",
      Properties: { RetentionInDays: 30 },
    });
    expect(Object.values(prod)[0]?.DeletionPolicy).toBe("Retain");
  });
});
