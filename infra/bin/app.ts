import { App, Tags } from "aws-cdk-lib";
import { resolve } from "node:path";
import { ApiStack } from "../lib/api-stack";
import { AuthStack } from "../lib/auth-stack";
import { envNames, isEnvName, projectTag, region } from "../lib/config";
import { GithubOidcStack } from "../lib/github-oidc-stack";
import { MediaStack } from "../lib/media-stack";
import { WebStack } from "../lib/web-stack";

const app = new App();

const envName = app.node.tryGetContext("env");
if (!isEnvName(envName)) {
  throw new Error(`Pass the environment: -c env=${envNames.join("|")} (got "${String(envName)}")`);
}

const awsEnv = { account: process.env.CDK_DEFAULT_ACCOUNT, region };
const webDistPath = resolve(__dirname, "../../apps/web/dist");

// Not on prod until sign-in is tested on dev. Without it, prod has no sign-in or admin portal.
const authStack =
  envName === "prod"
    ? undefined
    : new AuthStack(app, `HomieStore-${envName}-Auth`, {
        env: awsEnv,
        envName,
        description: `homie-store user accounts (${envName})`,
      });
if (authStack) {
  Tags.of(authStack).add("env", envName);
  Tags.of(authStack).add("stage", "1");
}

// User files belong to accounts, so this follows the auth stack.
const mediaStack =
  authStack &&
  new MediaStack(app, `HomieStore-${envName}-Media`, {
    env: awsEnv,
    envName,
    description: `homie-store user files (${envName})`,
  });
if (mediaStack) {
  Tags.of(mediaStack).add("env", envName);
  Tags.of(mediaStack).add("stage", "1");
}

const api = new ApiStack(app, `HomieStore-${envName}-Api`, {
  env: awsEnv,
  envName,
  auth: authStack?.auth,
  userMedia: mediaStack?.userMedia,
  description: `homie-store API (${envName})`,
});
Tags.of(api).add("env", envName);
Tags.of(api).add("stage", "1");

const web = new WebStack(app, `HomieStore-${envName}-Web`, {
  env: awsEnv,
  envName,
  webDistPath,
  apiUrl: api.httpApi.apiEndpoint,
  auth: authStack?.auth,
  userMediaUrl: mediaStack && `https://${mediaStack.userMedia.bucketRegionalDomainName}`,
  description: `homie-store storefront website (${envName})`,
});
Tags.of(web).add("env", envName);
Tags.of(web).add("stage", "1");

// Shared by all environments; deployed once by hand (see the stack's comment).
new GithubOidcStack(app, "HomieStore-GithubOidc", {
  env: awsEnv,
  githubRepo: app.node.getContext("githubRepo") as string,
  environments: envNames,
  description: "GitHub Actions OIDC deploy role for homie-store",
});

Tags.of(app).add("project", projectTag);
