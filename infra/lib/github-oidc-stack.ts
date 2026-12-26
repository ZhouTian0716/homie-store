import { CfnOutput, Duration, Stack, type StackProps } from "aws-cdk-lib";
import * as iam from "aws-cdk-lib/aws-iam";
import type { Construct } from "constructs";

export interface GithubOidcStackProps extends StackProps {
  /**
   * Repository allowed to deploy, as GitHub names it in its login token:
   * `owner@ownerId/repo@repoId`. The plain `owner/repo` is rejected by AWS.
   */
  readonly githubRepo: string;
  /** GitHub Environments allowed to deploy (the deploy jobs run in these). */
  readonly environments: readonly string[];
}

/**
 * Lets GitHub Actions deploy without stored AWS keys. Deployed once by hand:
 *   pnpm --filter @homie/infra deploy:github-oidc
 * The role can only assume the CDK bootstrap roles, so CloudFormation does the actual work.
 */
export class GithubOidcStack extends Stack {
  constructor(scope: Construct, id: string, props: GithubOidcStackProps) {
    super(scope, id, props);

    const provider = new iam.OidcProviderNative(this, "GithubProvider", {
      url: "https://token.actions.githubusercontent.com",
      clientIds: ["sts.amazonaws.com"],
    });

    const role = new iam.Role(this, "DeployRole", {
      description: `GitHub Actions deploys for ${props.githubRepo}`,
      maxSessionDuration: Duration.hours(1),
      assumedBy: new iam.WebIdentityPrincipal(provider.oidcProviderArn, {
        StringEquals: {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        },
        StringLike: {
          "token.actions.githubusercontent.com:sub": props.environments.map(
            (environment) => `repo:${props.githubRepo}:environment:${environment}`
          ),
        },
      }),
    });

    role.addToPolicy(
      new iam.PolicyStatement({
        actions: ["sts:AssumeRole"],
        resources: [`arn:${this.partition}:iam::${this.account}:role/cdk-hnb659fds-*`],
      })
    );

    new CfnOutput(this, "DeployRoleArn", {
      description: "Set as the AWS_DEPLOY_ROLE_ARN variable in GitHub (Settings → Variables)",
      value: role.roleArn,
    });
  }
}
