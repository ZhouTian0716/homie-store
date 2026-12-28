import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import { CorsHttpMethod, HttpApi } from "aws-cdk-lib/aws-apigatewayv2";
import { HttpLambdaIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import type { ITableV2 } from "aws-cdk-lib/aws-dynamodb";
import { PolicyStatement } from "aws-cdk-lib/aws-iam";
import { Architecture, Runtime } from "aws-cdk-lib/aws-lambda";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { LogGroup, RetentionDays } from "aws-cdk-lib/aws-logs";
import type { IBucket } from "aws-cdk-lib/aws-s3";
import type { Construct } from "constructs";
import { resolve } from "node:path";
import type { AuthConfig } from "./auth-stack";
import { webOrigins, type EnvName } from "./config";

export interface ApiStackProps extends StackProps {
  readonly envName: EnvName;
  /** Without it, the API refuses every signed-in call. */
  readonly auth?: AuthConfig;
  /** Bucket for users' files. */
  readonly userMedia?: IBucket;
  /** Bucket for product pictures and videos. */
  readonly productMedia?: IBucket;
  /** The database. */
  readonly table?: ITableV2;
}

/**
 * The API: API Gateway (HTTP API) sends every request to one Lambda, and Express does the routing.
 * New routes go in apps/api; this file only changes when AWS resources or permissions change.
 */
export class ApiStack extends Stack {
  readonly httpApi: HttpApi;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    const logGroup = new LogGroup(this, "ApiLogs", {
      retention: RetentionDays.ONE_MONTH,
      removalPolicy: props.envName === "prod" ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });

    const apiFunction = new NodejsFunction(this, "ApiFunction", {
      description: `homie-store API (${props.envName})`,
      entry: resolve(__dirname, "../../apps/api/src/lambda.ts"),
      runtime: Runtime.NODEJS_22_X,
      architecture: Architecture.ARM_64,
      memorySize: 512,
      timeout: Duration.seconds(15),
      logGroup,
      environment: {
        NODE_OPTIONS: "--enable-source-maps",
        ...(props.auth && {
          COGNITO_USER_POOL_ID: props.auth.userPoolId,
          COGNITO_CLIENT_ID: props.auth.clientId,
        }),
        ...(props.userMedia && { USER_MEDIA_BUCKET: props.userMedia.bucketName }),
        ...(props.productMedia && { PRODUCT_MEDIA_BUCKET: props.productMedia.bucketName }),
        ...(props.table && { TABLE_NAME: props.table.tableName }),
      },
      bundling: { minify: true, sourceMap: true, target: "node22" },
    });

    // The admin user list. Read only.
    if (props.auth) {
      apiFunction.addToRolePolicy(
        new PolicyStatement({
          actions: ["cognito-idp:ListUsers", "cognito-idp:ListUsersInGroup"],
          resources: [
            this.formatArn({
              service: "cognito-idp",
              resource: "userpool",
              resourceName: props.auth.userPoolId,
            }),
          ],
        })
      );
    }

    // Signed links can do only what the API itself may do.
    props.userMedia?.grantPut(apiFunction, "users/*");
    props.userMedia?.grantDelete(apiFunction, "users/*");
    props.productMedia?.grantPut(apiFunction, "stores/*");

    // The API saves records but never deletes them.
    props.table?.grantReadData(apiFunction);
    props.table?.grant(apiFunction, "dynamodb:PutItem");

    this.httpApi = new HttpApi(this, "HttpApi", {
      apiName: `homie-store-${props.envName}`,
      defaultIntegration: new HttpLambdaIntegration("Express", apiFunction),
      corsPreflight: {
        allowOrigins: [...webOrigins[props.envName]],
        allowHeaders: [
          "authorization",
          "content-type",
          "accept-language",
          "x-store-id",
          "x-market",
        ],
        allowMethods: [
          CorsHttpMethod.GET,
          CorsHttpMethod.POST,
          CorsHttpMethod.PUT,
          CorsHttpMethod.PATCH,
          CorsHttpMethod.DELETE,
        ],
        maxAge: Duration.hours(1),
      },
    });

    new CfnOutput(this, "ApiUrl", {
      description: "API base URL",
      value: this.httpApi.apiEndpoint,
    });
  }
}
