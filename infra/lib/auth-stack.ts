import { CfnOutput, Duration, RemovalPolicy, Stack, type StackProps } from "aws-cdk-lib";
import * as cognito from "aws-cdk-lib/aws-cognito";
import { Policy, PolicyStatement } from "aws-cdk-lib/aws-iam";
import { Architecture, Runtime } from "aws-cdk-lib/aws-lambda";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { LogGroup, RetentionDays } from "aws-cdk-lib/aws-logs";
import type { Construct } from "constructs";
import { resolve } from "node:path";
import type { EnvName } from "./config";

/** What the API and website need to use the user pool. Not secret. */
export interface AuthConfig {
  readonly userPoolId: string;
  readonly clientId: string;
}

export interface AuthStackProps extends StackProps {
  readonly envName: EnvName;
}

/**
 * One user pool for customers and admins. Anyone can sign up and is a customer; admins are added
 * to the `admin` group by hand (Tech/Notes/userpool-operation.md).
 *
 * Changing `signInAliases`, `signInCaseSensitive` or the required attributes later REPLACES the
 * pool and loses its users.
 */
export class AuthStack extends Stack {
  readonly auth: AuthConfig;

  constructor(scope: Construct, id: string, props: AuthStackProps) {
    super(scope, id, props);
    const isProd = props.envName === "prod";

    const lastActive = new NodejsFunction(this, "LastActive", {
      description: `Saves when users were last active (${props.envName})`,
      entry: resolve(__dirname, "../../apps/api/src/triggers/last-active.ts"),
      runtime: Runtime.NODEJS_22_X,
      architecture: Architecture.ARM_64,
      memorySize: 512, // more memory also means a faster start, and sign-in waits for this
      timeout: Duration.seconds(5),
      logGroup: new LogGroup(this, "LastActiveLogs", {
        retention: RetentionDays.ONE_MONTH,
        removalPolicy: isProd ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
      }),
      bundling: { minify: true, target: "node22" },
    });

    const userPool = new cognito.UserPool(this, "Users", {
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      signInCaseSensitive: false,
      standardAttributes: { email: { required: true, mutable: true } },
      autoVerify: { email: true },
      // Custom attributes can never be removed or renamed. Users can't write this one: it is not in
      // the app client's writeAttributes.
      customAttributes: {
        last_active: new cognito.StringAttribute({ mutable: true, minLen: 1, maxLen: 40 }),
      },
      lambdaTriggers: { preTokenGeneration: lastActive },
      // A changed email counts only after it is verified.
      keepOriginal: { email: true },
      // Must match packages/shared/src/schemas/account.ts.
      passwordPolicy: {
        minLength: 10,
        requireLowercase: true,
        requireUppercase: true,
        requireDigits: true,
        requireSymbols: false,
      },
      // Each user can turn it on in "My account". Nobody has to, admins included.
      mfa: cognito.Mfa.OPTIONAL,
      mfaSecondFactor: { sms: false, otp: true },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      deletionProtection: isProd,
      removalPolicy: isProd ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });

    // A separate policy, because the function's own one would make the function and the user pool
    // depend on each other.
    new Policy(this, "LastActivePolicy", {
      statements: [
        new PolicyStatement({
          actions: ["cognito-idp:AdminUpdateUserAttributes"],
          resources: [userPool.userPoolArn],
        }),
      ],
      roles: lastActive.role ? [lastActive.role] : [],
    });

    userPool.addGroup("Admins", { groupName: "admin", description: "Can use the admin portal" });

    const client = userPool.addClient("Web", {
      authFlows: { userSrp: true },
      disableOAuth: true,
      preventUserExistenceErrors: true,
      accessTokenValidity: Duration.hours(1),
      idTokenValidity: Duration.hours(1),
      refreshTokenValidity: Duration.days(30),
      // What users may set themselves: packages/shared/src/schemas/user-profile.ts.
      writeAttributes: new cognito.ClientAttributes().withStandardAttributes({
        email: true,
        locale: true,
        givenName: true,
        familyName: true,
        phoneNumber: true,
        gender: true,
        address: true,
        profilePicture: true,
      }),
    });

    this.auth = { userPoolId: userPool.userPoolId, clientId: client.userPoolClientId };

    new CfnOutput(this, "UserPoolId", { value: userPool.userPoolId });
    new CfnOutput(this, "ClientId", { value: client.userPoolClientId });
  }
}
