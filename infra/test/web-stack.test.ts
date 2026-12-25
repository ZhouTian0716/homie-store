import { expect, test } from "@playwright/test";
import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WebStack } from "../lib/web-stack";

function synth(envName: "dev" | "prod") {
  const dist = mkdtempSync(join(tmpdir(), "homie-web-"));
  writeFileSync(join(dist, "index.html"), "<!doctype html>");
  const app = new App();
  const stack = new WebStack(app, `Test-${envName}`, {
    envName,
    webDistPath: dist,
    apiUrl: "https://api.example",
    env: { account: "123456789012", region: "ap-southeast-2" },
  });
  return Template.fromStack(stack);
}

/** The settings CDK writes into config.js during the deploy. */
function webConfig(envName: "dev" | "prod"): unknown {
  const deployments = Object.values(synth(envName).findResources("Custom::CDKBucketDeployment"));
  const markers = deployments.flatMap(
    ({ Properties }) => (Properties.SourceMarkers ?? []) as Record<string, string>[]
  );
  const values = markers.flatMap((marker) => Object.values(marker));
  expect(values).toHaveLength(1);
  return JSON.parse(values[0] ?? "");
}

test.describe("WebStack", () => {
  test("keeps the bucket private and encrypted", () => {
    synth("dev").hasResourceProperties("AWS::S3::Bucket", {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
      BucketEncryption: Match.anyValue(),
    });
  });

  test("serves the site through CloudFront with OAC, HTTPS and SPA fallback", () => {
    const template = synth("dev");
    template.resourceCountIs("AWS::CloudFront::OriginAccessControl", 1);
    template.hasResourceProperties("AWS::CloudFront::Distribution", {
      DistributionConfig: Match.objectLike({
        DefaultRootObject: "index.html",
        PriceClass: "PriceClass_All",
        DefaultCacheBehavior: Match.objectLike({ ViewerProtocolPolicy: "redirect-to-https" }),
        CustomErrorResponses: [
          Match.objectLike({ ErrorCode: 403, ResponseCode: 200, ResponsePagePath: "/index.html" }),
          Match.objectLike({ ErrorCode: 404, ResponseCode: 200, ResponsePagePath: "/index.html" }),
        ],
      }),
    });
  });

  test("tells each site its API address, and hides the demo page and notice on prod", () => {
    expect(webConfig("dev")).toEqual({
      apiUrl: "https://api.example",
      demoPage: true,
      demoNotice: true,
    });
    expect(webConfig("prod")).toEqual({
      apiUrl: "https://api.example",
      demoPage: false,
      demoNotice: false,
    });
  });

  test("removes dev buckets but retains prod buckets", () => {
    const dev = synth("dev").findResources("AWS::S3::Bucket");
    const prod = synth("prod").findResources("AWS::S3::Bucket");
    expect(Object.values(dev)[0]?.DeletionPolicy).toBe("Delete");
    expect(Object.values(prod)[0]?.DeletionPolicy).toBe("Retain");
  });

  test("fails clearly when the web app has not been built", () => {
    expect(
      () =>
        new WebStack(new App(), "Missing", {
          envName: "dev",
          webDistPath: join(tmpdir(), "does-not-exist"),
          apiUrl: "https://api.example",
        })
    ).toThrow(/pnpm --filter @homie\/web build/);
  });
});
