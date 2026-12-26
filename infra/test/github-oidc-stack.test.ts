import { expect, test } from "@playwright/test";
import { App } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import cdkConfig from "../cdk.json";
import { envNames } from "../lib/config";
import { GithubOidcStack } from "../lib/github-oidc-stack";

test("only this repository's dev and prod environments can deploy", () => {
  const { githubRepo } = cdkConfig.context;
  // GitHub's token includes the owner and repository IDs; AWS rejects the login without them.
  expect(githubRepo).toMatch(/^[^/@]+@\d+\/[^/@]+@\d+$/);

  const stack = new GithubOidcStack(new App(), "Test", { githubRepo, environments: envNames });
  Template.fromStack(stack).hasResourceProperties("AWS::IAM::Role", {
    AssumeRolePolicyDocument: {
      Statement: [
        {
          Condition: {
            StringLike: {
              "token.actions.githubusercontent.com:sub": [
                `repo:${githubRepo}:environment:dev`,
                `repo:${githubRepo}:environment:prod`,
              ],
            },
          },
        },
      ],
    },
  });
});
