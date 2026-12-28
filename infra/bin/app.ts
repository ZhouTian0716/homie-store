import { App, Tags } from "aws-cdk-lib";
import { resolve } from "node:path";
import { ApiStack } from "../lib/api-stack";
import { AuthStack } from "../lib/auth-stack";
import { envNames, isEnvName, projectTag, region } from "../lib/config";
import { DataStack } from "../lib/data-stack";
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

const authStack = new AuthStack(app, `HomieStore-${envName}-Auth`, {
  env: awsEnv,
  envName,
  description: `homie-store user accounts (${envName})`,
});
Tags.of(authStack).add("env", envName);
Tags.of(authStack).add("stage", "1");

const mediaStack = new MediaStack(app, `HomieStore-${envName}-Media`, {
  env: awsEnv,
  envName,
  description: `homie-store user files and product media (${envName})`,
});
Tags.of(mediaStack).add("env", envName);
Tags.of(mediaStack).add("stage", "1");

const dataStack = new DataStack(app, `HomieStore-${envName}-Data`, {
  env: awsEnv,
  envName,
  description: `homie-store database (${envName})`,
});
Tags.of(dataStack).add("env", envName);
Tags.of(dataStack).add("stage", "1");

const api = new ApiStack(app, `HomieStore-${envName}-Api`, {
  env: awsEnv,
  envName,
  auth: authStack.auth,
  userMedia: mediaStack.userMedia,
  productMedia: mediaStack.productMedia,
  table: dataStack.table,
  description: `homie-store API (${envName})`,
});
Tags.of(api).add("env", envName);
Tags.of(api).add("stage", "1");

const web = new WebStack(app, `HomieStore-${envName}-Web`, {
  env: awsEnv,
  envName,
  webDistPath,
  apiUrl: api.httpApi.apiEndpoint,
  auth: authStack.auth,
  userMediaUrl: `https://${mediaStack.userMedia.bucketRegionalDomainName}`,
  productMediaUrl: mediaStack.productMediaUrl,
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
