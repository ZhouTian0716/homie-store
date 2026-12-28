# homie-store

Online store platform for a jewellery sourcing and trading business (Australia and China). This README is for developers working on the repository.

- What we are building and why: [Business plan](Business/Business-Plan.md)
- Architecture and decisions: [Tech stack](Tech/Tech-Stack.md)
- What has been done so far: [Progress notes](Progress-Notes/)

**Current stage:** Stage 1, round 1. The repository, CI, the web app shell, the CDK hosting and a minimal API (health check and a demo) are in place. Sign-in (Cognito) and an admin portal exist on dev only, once `HomieStore-dev-Auth` is deployed. The database (DynamoDB) holds a demo catalogue, shown in the admin portal under Products. The storefront does not use it yet. The web app calls the API only on the demo page (local and dev site).

| Environment | URL                                     | Deployed by                                                               |
| ----------- | --------------------------------------- | ------------------------------------------------------------------------- |
| `dev`       | <https://d368pbbt06kv8d.cloudfront.net> | CI on every push to `dev` once enabled (§7), or `pnpm deploy:dev` locally |
| `prod`      | <https://dpbx60880bms7.cloudfront.net>  | CI on every push or merge to `main` once enabled (§7)                     |

---

## 1. Prerequisites

| Tool        | Version                                     | Notes                                                                                        |
| ----------- | ------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Node.js     | 22 (from `.nvmrc`)                          | `nvm use` in the repo root. Vite 8 does not run on Node 18.                                  |
| pnpm        | Pinned in `package.json` (`packageManager`) | Installed by Corepack. Don't install pnpm globally.                                          |
| AWS CLI v2  | Any recent                                  | Only for deploys. Credentials for the target account, region `ap-southeast-2`.               |
| AWS CDK CLI | —                                           | Not needed globally: the repo uses its own copy (`pnpm --filter @homie/infra exec cdk ...`). |

## 2. First-time setup

```sh
nvm use               # Node 22
corepack enable       # lets Corepack provide the pinned pnpm
pnpm install
pnpm exec playwright install chromium   # test browser, once per Playwright version
pnpm dev              # web: http://localhost:5173, API: http://localhost:3000/v1/health
```

If `pnpm` says the project is configured for yarn, a parent folder's `package.json` pins yarn. Run pnpm as `corepack pnpm <command>` instead.

## 3. Repository layout

```
apps/
  web/                React 18 + Vite + MUI storefront (SPA)
    src/app/          Routing, language layout, locale preference
    src/components/   Header, footer, language switcher, theme toggle, demo notice
    src/pages/        Pages (home, not found)
    src/locales/      Translation files: en/, zh-CN/
    src/theme/        MUI theme (light/dark colour schemes, fonts, MUI locale packs)
    src/config/       Brand name and per-environment settings
    scripts/          check-locales.mjs
  api/                Express API: runs locally and on AWS Lambda
    src/app.ts        The Express app: middleware and routes
    src/local.ts      Local entry point (listens on port 3000)
    src/lambda.ts     Lambda entry point
    src/modules/      One folder per business area (health and demo for now)
    src/db/           Database: record shapes, keys and the table client
    seed/             Demo catalogue and the script that loads it
    src/trpc/         tRPC setup and the list of routers
    src/middleware/   Request logging, errors, no-store caching
packages/
  shared/             Code shared by web, API and infra (locale list and helpers for now)
  config/             Shared tsconfig presets (base, react, node)
e2e/                  End-to-end tests: web/ (browser) and api/ (HTTP requests)
infra/                AWS CDK app
  bin/app.ts          Entry point: picks the environment from `-c env=dev|prod`
  lib/web-stack.ts    Storefront websites
  lib/api-stack.ts    API Gateway + Lambda for apps/api
  lib/constructs/     StoreSite: S3 + CloudFront + deployment for one storefront
  lib/github-oidc-stack.ts  GitHub Actions deploy role (no stored AWS keys)
  test/               CDK assertion tests
.github/workflows/    ci.yml (checks, then deploys `dev` or `main` to its environment)
Business/ Tech/       Planning documents (edited by hand; Prettier ignores them)
Progress-Notes/       One note per round of work
```

Packages are named `@homie/<name>`. Workspace packages export TypeScript source directly (no build step); Vite, Playwright and tsx compile it.

## 4. Everyday commands

Run from the repo root.

| Command                             | What it does                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------ |
| `pnpm dev`                          | Web app (<http://localhost:5173>) and API (<http://localhost:3000>) with hot reload  |
| `pnpm lint`                         | ESLint over the whole repo                                                           |
| `pnpm typecheck`                    | `tsc --noEmit` in every package                                                      |
| `pnpm test`                         | All tests: unit, then end-to-end                                                     |
| `pnpm test:unit`                    | Logic, API and CDK tests. No browser or servers                                      |
| `pnpm test:e2e`                     | Real browser and API. Starts both, or reuses a running `pnpm dev`                    |
| `pnpm check:locales`                | Fails if a language is missing (or has extra) translation keys compared with English |
| `pnpm format` / `pnpm format:check` | Prettier write / check                                                               |
| `pnpm build`                        | Build every package that has a build (currently the web app → `apps/web/dist`)       |
| `pnpm synth`                        | Build the web app, then synthesise the CDK app for `dev`                             |
| `pnpm deploy:dev`                   | Build the web app and deploy the `dev` website and API                               |
| `pnpm seed:dev`                     | Add missing demo records to the `dev` database (see §5, Database)                    |

Run one package's script with a filter, for example `pnpm --filter @homie/web build`.

**Before pushing**, run what CI runs:

```sh
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm check:locales && pnpm synth
```

## 5. Working on the web app

### Languages and translations

- The URL starts with the language: `/en-au/...` or `/zh-cn/...`. Visiting `/` redirects to the saved choice or the browser language. A path without a language (e.g. `/rings`) is redirected to `/<language>/rings`.
- The language list lives in [packages/shared/src/locales.ts](packages/shared/src/locales.ts). `enabled: false` keeps a language ready but hidden (e.g. `en-US`).
- UI text lives in `apps/web/src/locales/<lang>/common.json`. `en/` holds all English, and `en-AU`/`en-US` fall back to it. Add a regional folder only where wording differs.
- Keys are type-checked: `t('hero.title')` fails to compile if the key isn't in the English file.
- **Adding text:** add the key to `en/common.json` **and** `zh-CN/common.json`, then run `pnpm check:locales`.
- **No hard-coded text in components.** All visible text goes through `t()`.
- **Adding a language:** add it to `LOCALES`, add a translation folder and register it in [apps/web/src/i18n.ts](apps/web/src/i18n.ts). If MUI has a locale pack for it, map it in [apps/web/src/theme/theme.ts](apps/web/src/theme/theme.ts).

### Theme

- Light and dark colour schemes are defined in [apps/web/src/theme/theme.ts](apps/web/src/theme/theme.ts) and switched with MUI CSS variables. The toggle follows the device until clicked; MUI remembers the choice in `localStorage`.
- In `sx` callbacks, read colours from `(theme.vars ?? theme).palette` so they follow the active scheme.
- System fonts only. Don't add Google Fonts or other external CDNs: they are blocked in mainland China.

### Brand

The brand name and wordmark are in [apps/web/src/config/brand.ts](apps/web/src/config/brand.ts). Don't hard-code the brand anywhere else. The "Preview site" notice shows everywhere except prod (`demoNotice` in [infra/lib/web-stack.ts](infra/lib/web-stack.ts)).

### API (`apps/api`)

- Run it alone with `pnpm --filter @homie/api dev`, then open <http://localhost:3000/v1/health>. Set `PORT` to use another port.
- **Adding a route:** create `src/modules/<area>/routes.ts` with an Express router and mount it in [apps/api/src/app.ts](apps/api/src/app.ts) under `/v1`.
- **Errors:** throw `new AppError(status, code, message)` for errors the caller may see. Anything else is logged and returned as a generic 500. Every error has the shape `{ error: { code, message, details? } }`.
- **Never log** headers, query strings, bodies or whole Lambda events: they can hold login tokens and customer details.
- **Who may call a procedure:** `publicProcedure`, `customerProcedure` (signed in) or `adminProcedure` (admin group), in [apps/api/src/trpc/init.ts](apps/api/src/trpc/init.ts). Everything under `admin` in the router must use `adminProcedure`.
- `jwt-decode` does not verify tokens, so never use it for login or permission checks.
- `@codegenie/serverless-express` stays on version 4: version 5 needs Node 24.

### Calling the API: one Zod schema, end to end

Run `pnpm dev` and open <http://localhost:5173/en-au/demo> for a working example. It is also on the dev site, but not on prod.

1. **Schema:** [packages/shared/src/schemas/demo.ts](packages/shared/src/schemas/demo.ts). TypeScript types come from it with `z.infer`, so never write the same shape by hand.
2. **API:** a tRPC router in `src/modules/<area>/trpc.ts` uses the schema for `.input()` and `.output()`. Register it in [apps/api/src/trpc/router.ts](apps/api/src/trpc/router.ts).
3. **Web:** [DemoPage.tsx](apps/web/src/pages/DemoPage.tsx) calls it with React Query, and the form validates with the same schema through `zodResolver`.

- **tRPC (`lib/trpc.ts`)** is for our own API. Inputs and results are typed automatically.
- **axios (`lib/http.ts`)** is for everything else, such as REST routes and S3 uploads. Its responses are untyped, so check them with a schema: `schema.parse(response.data)`.
- Always call both through React Query (`useQuery`, `useMutation`).
- The web app imports only the `AppRouter` **type** from `@homie/api`, never server code.
- The API address comes from `/config.js`, loaded before the app starts. `pnpm dev` uses [apps/web/public/config.js](apps/web/public/config.js); on AWS, CDK writes one per environment ([infra/lib/web-stack.ts](infra/lib/web-stack.ts)). It is public, so no secrets.

### Sign-in and admin portal

- One Cognito user pool per environment ([infra/lib/auth-stack.ts](infra/lib/auth-stack.ts)). Making someone an admin: [Tech/Notes/userpool-operation.md](Tech/Notes/userpool-operation.md).
- `pnpm dev` uses the **dev** user pool. Its two IDs, printed by the `HomieStore-dev-Auth` deploy, go in `auth` in [apps/web/public/config.js](apps/web/public/config.js) and in [apps/api/local.env](apps/api/local.env). They are not secret. Without them, sign-in and the admin portal are off.
- **User details** (name, phone, address) are stored in Cognito. Fields and rules: [user-profile.ts](packages/shared/src/schemas/user-profile.ts). A new field also needs adding to `writeAttributes` in the auth stack. Our own data refers to users by their Cognito `sub`, never by email.
- **Profile pictures** are public to view but need a presigned link to upload ([user-media.ts](apps/api/src/lib/user-media.ts) has the folder structure). For `pnpm dev`, set `USER_MEDIA_BUCKET` in [apps/api/local.env](apps/api/local.env) and `userMediaUrl` in [config.js](apps/web/public/config.js); the API signs links with your own AWS login.
- **Product pictures and videos** are uploaded in the edit dialog on the Products page, also with presigned links, and shown through CloudFront. For `pnpm dev`, set `PRODUCT_MEDIA_BUCKET` in [apps/api/local.env](apps/api/local.env) and `productMediaUrl` in [config.js](apps/web/public/config.js), both printed by the `HomieStore-dev-Media` deploy.
- Browser tests use a stand-in for Cognito ([e2e/web/fake-cognito.ts](e2e/web/fake-cognito.ts)).

### Database and demo data

One DynamoDB table per environment, `homie-store-<env>`. The design is in [Tech-Stack.md §3.3](Tech/Tech-Stack.md).

- **Where things are:** record shapes in [entities.ts](apps/api/src/db/entities.ts), keys in [items.ts](apps/api/src/db/items.ts), demo data in [apps/api/seed](apps/api/seed). Only repositories read the table.
- `pnpm dev` uses the **dev** table with your own AWS login.
- The public queries keep results in memory for a minute, so changes can take that long to show. The admin portal always reads the latest.

| Command                   | What it does                                                          |
| ------------------------- | --------------------------------------------------------------------- |
| `pnpm seed:dev`           | Adds missing demo records. Never changes existing ones                |
| `pnpm seed:dev --reset`   | Deletes all demo records, with any edits to them, and adds them again |
| `pnpm seed:dev --dry-run` | Checks the demo data and counts it. Writes nothing                    |
| `pnpm seed:prod`          | The same for prod. `--reset` also needs `--yes`                       |

**Changing the data model:** edit `entities.ts` (and `items.ts` for keys), update the seed files, then run `pnpm seed:dev --reset`. Demo records are found by their `demo: true` field, so records you added yourself stay, and need changing separately.

**A new environment** (such as prod): deploy it first, then run its seed command once.

### Tests (Playwright)

| Kind       | Where                                                       | Use it for                                             |
| ---------- | ----------------------------------------------------------- | ------------------------------------------------------ |
| Unit       | `*.test.ts` next to the code, `apps/api/test`, `infra/test` | Logic, schemas, API error handling, AWS resources      |
| End-to-end | `e2e/web/*.spec.ts`, `e2e/api/*.spec.ts`                    | What a user does in the browser, and real API requests |

- Import `test` and `expect` from `@playwright/test`. It is installed once at the repo root, so don't add it to each package. API tests import `test` from `apps/api/test/console.ts`, which collects the logs.
- Run some of the tests: `pnpm test:unit infra` or `pnpm test:e2e demo`.
- Watch and debug in a window: `pnpm test:e2e --ui`.
- Find elements the way a user does: `getByRole`, `getByLabel`, `getByText`.
- When a CI test fails, download `playwright-report` from the workflow run.

## 6. Infrastructure (AWS CDK)

- Region `ap-southeast-2`. Environment is chosen with `-c env=dev|prod`, and stacks are named `HomieStore-<env>-<Name>`.
- **`HomieStore-<env>-Web`** uses `StoreSite`:
  - A private S3 bucket that only CloudFront can read (Origin Access Control).
  - The free `*.cloudfront.net` address, HTTPS only, all edge locations.
  - Single-page-app fallback: 403/404 → `/index.html`.
  - Security headers.
  - `assets/*` is cached for a year; `index.html` is `no-cache`, and the CDN cache is cleared on every deploy.
  - `dev` buckets are deleted with the stack; `prod` buckets are kept.
- **`HomieStore-<env>-Api`**: an API Gateway HTTP API that sends every request to one Lambda running `apps/api`. Express does the routing, so new routes need no infrastructure change. CDK bundles the code itself; there is no separate API build step.
  - Browsers may call it only from the sites listed in `webOrigins` in [infra/lib/config.ts](infra/lib/config.ts).
  - Logs are kept for 30 days.
- **`HomieStore-<env>-Auth`**: the Cognito user pool, its `admin` group and the web app client.
- **`HomieStore-<env>-Data`**: the DynamoDB table. In `prod` it is backed up, protected from deletion, and kept if the stack is deleted.
- **`HomieStore-<env>-Media`**: the bucket for users' files, where only profile pictures are public, and the bucket for product pictures and videos, served through CloudFront.
- **`HomieStore-GithubOidc`** is account-wide and deployed once by hand (see §7).
- The web app must be built before synth or deploy. CDK stops with a clear error if `apps/web/dist` is missing. The root `pnpm synth` and `pnpm deploy:dev` scripts build it first.
- The account must be CDK-bootstrapped once per region (already done for the current account): `pnpm --filter @homie/infra exec cdk bootstrap aws://<account-id>/ap-southeast-2`.

| Task                                                  | Command                                                                     |
| ----------------------------------------------------- | --------------------------------------------------------------------------- |
| See what a deploy would change                        | `pnpm --filter @homie/web build && pnpm --filter @homie/infra diff:dev`     |
| Deploy `dev`                                          | `pnpm deploy:dev`                                                           |
| Deploy `prod` from a laptop (avoid; use the workflow) | `pnpm --filter @homie/web build && pnpm --filter @homie/infra deploy:prod`  |
| Remove the `dev` website (deletes its bucket)         | `pnpm --filter @homie/infra exec cdk destroy -c env=dev HomieStore-dev-Web` |

The website and API addresses are printed as the `SiteUrl` and `ApiUrl` stack outputs after each deploy.

### Set up and deploy a new environment

**A Git branch is not an environment.** A deploy uploads whatever is checked out to the environment named in the command. Running `pnpm deploy:dev` from any branch, including the `dev` branch, replaces the existing `dev` site (<https://d368pbbt06kv8d.cloudfront.net>). To get a separate site with its own URL, create a new environment. The steps below use `staging` as the example name.

1. **Add the name** in [infra/lib/config.ts](infra/lib/config.ts) (skip this for `prod`, which is already there):

   ```ts
   export const envNames = ["dev", "staging", "prod"] as const;
   ```

   Also add a `staging` entry to `webOrigins` in the same file. Use `[]` for the first deploy, because the site has no URL yet. Then put its `SiteUrl` there (no trailing slash) and deploy again, so the site can call the API.

2. **Check the AWS account.** It must be the intended one, and bootstrapped (already done for the current account; see the bootstrap command above).

   ```sh
   aws sts get-caller-identity
   ```

3. **Build, preview the changes, then deploy** from the repo root:

   ```sh
   pnpm --filter @homie/web build
   pnpm --filter @homie/infra exec cdk diff -c env=staging "HomieStore-staging-*"
   pnpm --filter @homie/infra exec cdk deploy -c env=staging "HomieStore-staging-*"
   ```

   The first deploy creates a new bucket and CloudFront distribution, so it takes several minutes. Other environments are not touched.

4. **Open the `SiteUrl`** printed at the end, and add it to the environment table at the top of this README.

To release a new version later, check out the branch you want and repeat step 3.

To remove the environment: `pnpm --filter @homie/infra exec cdk destroy -c env=staging "HomieStore-staging-*"`. Every environment except `prod` deletes its bucket.

These are manual deploys. CI only deploys the `dev` branch to `dev` and `main` to `prod`. To deploy the new environment from CI, add its branch to the `push` trigger and the branch-to-environment expressions in [ci.yml](.github/workflows/ci.yml), create a GitHub Environment with the same name, and rerun `pnpm --filter @homie/infra deploy:github-oidc` so the deploy role trusts it (see §7).

## 7. CI/CD (GitHub Actions)

- **[ci.yml](.github/workflows/ci.yml)** runs on every pull request and on pushes to `dev` and `main`: install → format check → lint → typecheck → tests → translation check → web build + CDK synth.
- **Deploys follow the branch:** a push or merge to `dev` deploys `dev`, and one to `main` deploys `prod`. The deploy job runs only after the checks pass, and only when the `AWS_DEPLOY_ROLE_ARN` repository variable is set. It is skipped until then.
- To redeploy without a new commit, open the run in the Actions tab and choose "Re-run all jobs".
- CI uses GitHub OIDC, so no AWS keys are stored in GitHub. The deploy role can only assume the CDK bootstrap roles.

**Enabling deploys from CI (one-off):**

1. `pnpm --filter @homie/web build && pnpm --filter @homie/infra deploy:github-oidc`
2. In GitHub, go to Settings → Environments and create `dev` and `prod`. Under "Deployment branches and tags", allow only the `dev` branch for `dev` and only `main` for `prod`. Adding required reviewers to `prod` would make each prod deploy wait for approval.
3. Go to Settings → Secrets and variables → Actions → Variables and add `AWS_DEPLOY_ROLE_ARN` with the `DeployRoleArn` output from step 1.

## 8. Dependencies

- Add a dependency to one package: `pnpm --filter @homie/web add <pkg>` (use `-D` for dev tools). Add root-level tooling with `pnpm add -Dw <pkg>`.
- Use `workspace:*` for internal packages.
- **Packages used by both web and API** (`axios`, `dayjs`, `microdiff`, `zod`) have one version, set under `catalog` in [pnpm-workspace.yaml](pnpm-workspace.yaml). Write `"catalog:"` as the version in each `package.json` that imports them. Put Zod schemas used by both sides in `packages/shared`, and use its date helpers ([dates.ts](packages/shared/src/dates.ts)) instead of calling `dayjs` or `Intl` directly.
- **pnpm's supply-chain protections stay on:**
  - Packages published in the last day are not installed. If an install fails for this reason, use a slightly older version range rather than adding exclusions.
  - Install scripts run only for packages listed under `allowBuilds` in [pnpm-workspace.yaml](pnpm-workspace.yaml). Add to that list only after checking what the script does.
- **Pinned on purpose:**
  - React 18: the stack decision.
  - React Router 7: version 8 needs React 19.
  - TypeScript `~6.0`: typescript-eslint doesn't support TypeScript 7 yet.
- **Watch:** `material-react-table` 3.2.1 was released before MUI 9. Tables, filters, editing and selection work, but the global search has no clear button, row checkboxes have no screen-reader label, and React logs unknown-prop warnings. Check for a newer release before relying on it widely.
- Commit `pnpm-lock.yaml`. CI installs with `--frozen-lockfile`.

## 9. Conventions

- TypeScript everywhere, strict mode. Shared compiler settings come from `packages/config`.
- Formatting: Prettier (single quotes, 100 columns), enforced in CI. Editor basics are in `.editorconfig`.
- No secrets in the repo. `.env*` files are ignored; document settings in `.env.example` when the API needs its first one.
- Planning docs in `Business/` and `Tech/` are edited by hand. Record decisions there, and add a note to `Progress-Notes/` after each round of work.

## 10. Troubleshooting

| Problem                                               | Fix                                                                                                                                              |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Unsupported engine` or Vite syntax errors            | You are on Node 18. Run `nvm use`.                                                                                                               |
| "This project is configured to use yarn"              | A parent folder pins yarn. Use `corepack pnpm <command>`.                                                                                        |
| `No web build found at .../apps/web/dist`             | Build first: `pnpm --filter @homie/web build` (or use `pnpm synth` / `pnpm deploy:dev`).                                                         |
| Install fails because a package is "too new"          | pnpm's one-day release wait. Allow a slightly older version in the range (see §8).                                                               |
| `Executable doesn't exist` when running tests         | The test browser is missing or outdated. Run `pnpm exec playwright install chromium`.                                                            |
| `ERR_PNPM_IGNORED_BUILDS`                             | A new dependency wants to run an install script. Review it, then add it to `allowBuilds` if needed.                                              |
| Deploy fails with an "assume role" or bootstrap error | Check AWS credentials and region (`aws sts get-caller-identity`) and that the account is bootstrapped.                                           |
| The site still shows the old version after a deploy   | `index.html` isn't cached and each deploy clears the CDN cache, so hard-refresh the page. If it persists, check the stack deployed successfully. |
