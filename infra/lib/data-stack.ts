import { CfnOutput, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import { AttributeType, TableV2 } from "aws-cdk-lib/aws-dynamodb";
import type { Construct } from "constructs";
import type { EnvName } from "./config";

export interface DataStackProps extends StackProps {
  readonly envName: EnvName;
}

const text = (name: string) => ({ name, type: AttributeType.STRING });

/**
 * One table for everything (Tech Stack §3.3). What the keys hold is decided in
 * apps/api/src/db/items.ts, so a new kind of record needs no change here.
 *
 * Changing the table's name or its PK/SK REPLACES the table and loses its data.
 */
export class DataStack extends Stack {
  readonly table: TableV2;

  constructor(scope: Construct, id: string, props: DataStackProps) {
    super(scope, id, props);
    const isProd = props.envName === "prod";

    this.table = new TableV2(this, "Table", {
      // A fixed name, so the seed script (apps/api/seed/run.ts) can find it.
      tableName: `homie-store-${props.envName}`,
      partitionKey: text("PK"),
      sortKey: text("SK"),
      globalSecondaryIndexes: [
        { indexName: "GSI1", partitionKey: text("GSI1PK"), sortKey: text("GSI1SK") },
        { indexName: "GSI2", partitionKey: text("GSI2PK"), sortKey: text("GSI2SK") },
      ],
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: isProd },
      deletionProtection: isProd,
      removalPolicy: isProd ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });

    new CfnOutput(this, "TableName", { value: this.table.tableName });
  }
}
