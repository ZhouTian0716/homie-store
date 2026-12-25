import { expect, test } from "@playwright/test";
import { App } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import type { EnvName } from "../lib/config";
import { MediaStack } from "../lib/media-stack";

const synth = (envName: EnvName) =>
  Template.fromStack(new MediaStack(new App(), `Test-${envName}`, { envName }));

test.describe("MediaStack", () => {
  test("lets anyone view profile pictures, and nothing else", () => {
    const [policy] = Object.values(synth("prod").findResources("AWS::S3::BucketPolicy"));
    const statements = policy?.Properties.PolicyDocument.Statement as Record<string, unknown>[];
    const allowed = statements.filter(({ Effect }) => Effect === "Allow");
    expect(allowed).toHaveLength(1);
    expect(allowed[0]).toMatchObject({ Action: "s3:GetObject", Principal: { AWS: "*" } });
    expect(JSON.stringify(allowed[0]?.Resource)).toContain('"/users/*/profile/picture.jpg"');
  });

  test("accepts uploads only from our own sites", () => {
    synth("prod").hasResourceProperties("AWS::S3::Bucket", {
      CorsConfiguration: {
        CorsRules: [
          { AllowedMethods: ["PUT"], AllowedOrigins: ["https://dpbx60880bms7.cloudfront.net"] },
        ],
      },
    });
  });

  test("never deletes prod files with the stack", () => {
    const [bucket] = Object.values(synth("prod").findResources("AWS::S3::Bucket"));
    expect(bucket?.DeletionPolicy).toBe("Retain");
  });
});
