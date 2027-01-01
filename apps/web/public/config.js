// Settings for `pnpm dev`. On AWS, each site gets its own config.js (infra/lib/web-stack.ts).
window.homieConfig = {
  // apiUrl: "https://o647hhdefk.execute-api.ap-southeast-2.amazonaws.com",
  apiUrl: "http://localhost:3000",
  demoPage: true,
  demoNotice: true,
  // The dev user pool and file bucket (HomieStore-dev-Auth and -Media stack outputs). Not secret.
  auth: { userPoolId: "ap-southeast-2_V8Lxk8of1", clientId: "13dbt4c76800m4lrac9cu8a38" },
  productMediaUrl: "https://d39gxyssxz9jc9.cloudfront.net",
  userMediaUrl:
    "https://homiestore-dev-media-usermediadef05d60-iubnxxqo87ur.s3.ap-southeast-2.amazonaws.com",
};
