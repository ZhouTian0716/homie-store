import { expect, test } from "@playwright/test";
import { App } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import type { EnvName } from "../lib/config";
import { MediaStack } from "../lib/media-stack";

const synth = (envName: EnvName) =>
  Template.fromStack(new MediaStack(new App(), `Test-${envName}`, { envName }));

test.describe("MediaStack", () => {
  test("lets anyone view profile pictures, and nothing else", () => {
    const policies = Object.entries(synth("prod").findResources("AWS::S3::BucketPolicy"));
    const policy = policies.find(([id]) => id.startsWith("UserMedia"))?.[1];
    const statements = policy?.Properties.PolicyDocument.Statement as Record<string, unknown>[];
    const allowed = statements.filter(({ Effect }) => Effect === "Allow");
    expect(allowed).toHaveLength(1);
    expect(allowed[0]).toMatchObject({ Action: "s3:GetObject", Principal: { AWS: "*" } });
    expect(JSON.stringify(allowed[0]?.Resource)).toContain('"/users/*/profile/picture.jpg"');
  });

  test("accepts uploads only from our own sites", () => {
    synth("prod").allResourcesProperties("AWS::S3::Bucket", {
      CorsConfiguration: {
        CorsRules: [
          { AllowedMethods: ["PUT"], AllowedOrigins: ["https://dpbx60880bms7.cloudfront.net"] },
        ],
      },
    });
  });

  test("serves product media only through CloudFront", () => {
    const template = synth("prod");
    const policies = Object.entries(template.findResources("AWS::S3::BucketPolicy"));
    const policy = policies.find(([id]) => id.startsWith("ProductMedia"))?.[1];
    const statements = policy?.Properties.PolicyDocument.Statement as Record<string, unknown>[];
    expect(statements.filter(({ Effect }) => Effect === "Allow")).toMatchObject([
      { Action: "s3:GetObject", Principal: { Service: "cloudfront.amazonaws.com" } },
    ]);
    template.hasResourceProperties("AWS::S3::Bucket", {
      PublicAccessBlockConfiguration: { BlockPublicPolicy: true, RestrictPublicBuckets: true },
    });
  });

  test("never deletes prod files with the stack", () => {
    const buckets = Object.values(synth("prod").findResources("AWS::S3::Bucket"));
    expect(buckets.map(({ DeletionPolicy }) => DeletionPolicy)).toEqual(["Retain", "Retain"]);
  });
});
