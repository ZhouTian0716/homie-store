import { expect, test } from "@playwright/test";
import { App } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import type { EnvName } from "../lib/config";
import { DataStack } from "../lib/data-stack";

function table(envName: EnvName) {
  const template = Template.fromStack(new DataStack(new App(), `Test-${envName}`, { envName }));
  return Object.values(template.findResources("AWS::DynamoDB::GlobalTable"))[0];
}

test.describe("DataStack", () => {
  test("has the name the seed script writes to, and both indexes", () => {
    const properties = table("dev")?.Properties;
    expect(properties.TableName).toBe("homie-store-dev");
    expect(properties.BillingMode).toBe("PAY_PER_REQUEST");
    const indexes = properties.GlobalSecondaryIndexes as { IndexName: string }[];
    expect(indexes.map(({ IndexName }) => IndexName)).toEqual(["GSI1", "GSI2"]);
  });

  test("protects and backs up prod data", () => {
    const prod = table("prod");
    expect(prod?.DeletionPolicy).toBe("Retain");
    expect(prod?.Properties.Replicas[0]).toMatchObject({
      DeletionProtectionEnabled: true,
      PointInTimeRecoverySpecification: { PointInTimeRecoveryEnabled: true },
    });
  });
});
