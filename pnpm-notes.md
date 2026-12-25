# pnpm notes

How we use pnpm in this repo. Run every command from the repo root.

## The basics

- This is a monorepo: one repo with several packages (`@homie/web`, `@homie/api`, `@homie/shared`, `@homie/config`, `@homie/infra`). One `pnpm install` covers all of them.
- `pnpm add` updates `package.json`, updates `pnpm-lock.yaml` and installs the package. You don't need to run `pnpm install` after it.
- `--filter <name>` runs a command for one package. The name is the `"name"` in its `package.json`, not the folder.
- A package can only import what its own `package.json` lists. If web and API both import `zod`, both must list it.

## Which command to use

| Situation                                                  | Command                                     |
| ---------------------------------------------------------- | ------------------------------------------- |
| First setup, or dependencies changed after a pull          | `pnpm install`                              |
| You edited `package.json` or `pnpm-workspace.yaml` by hand | `pnpm install`                              |
| Add a package                                              | `pnpm --filter @homie/web add <pkg>`        |
| Add a dev-only package (types, testing)                    | `pnpm --filter @homie/web add -D <pkg>`     |
| Add a tool for the whole repo                              | `pnpm add -Dw <pkg>`                        |
| Add a package that is in the catalog                       | `pnpm --filter @homie/api add zod@catalog:` |
| Remove a package                                           | `pnpm --filter @homie/web remove <pkg>`     |
| Run a script in one package                                | `pnpm --filter @homie/web build`            |
| Run a script in every package that has it                  | `pnpm -r --if-present typecheck`            |
| See what is outdated                                       | `pnpm outdated -r`                          |
| See which version is installed, and why                    | `pnpm why -r <pkg>`                         |

## Shared versions: the catalog

Packages used by both web and API have their version set once, under `catalog` in [pnpm-workspace.yaml](pnpm-workspace.yaml):

```yaml
catalog:
  zod: ^4.6.7
```

Each `package.json` that uses it says:

```json
"zod": "catalog:"
```

To add a new shared package:

1. Add it and its version under `catalog`.
2. Run `pnpm --filter <name> add <pkg>@catalog:` for each package that imports it.

To change a version, edit it under `catalog` and run `pnpm install`.

## Version ranges and the lockfile

- `^4.6.7` is a range: 4.6.7 or any newer 4.x, but never 5.
- `pnpm-lock.yaml` records the exact version installed. CI and deploys use that one.
- Always commit `pnpm-lock.yaml` together with the `package.json` or `pnpm-workspace.yaml` change. CI installs with `--frozen-lockfile`, which fails if they don't match.
- Never edit `pnpm-lock.yaml` by hand.

## If you know npm

| npm                      | pnpm                             |
| ------------------------ | -------------------------------- |
| `npm install`            | `pnpm install`                   |
| `npm install <pkg>`      | `pnpm add <pkg>`                 |
| `npm install -D <pkg>`   | `pnpm add -D <pkg>`              |
| `npm uninstall <pkg>`    | `pnpm remove <pkg>`              |
| `npm run dev`            | `pnpm dev`                       |
| `npx <tool>` (installed) | `pnpm exec <tool>`               |
| `npx <tool>` (one-off)   | `pnpm dlx <tool>`                |
| `npm ci`                 | `pnpm install --frozen-lockfile` |

Don't run `npm install` or `yarn` in this repo. They create a second lockfile and a different `node_modules`.

## Common problems

| Problem                                               | Fix                                                                                                                    |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| "This project is configured to use yarn"              | A parent folder pins yarn. Use `corepack pnpm <command>`.                                                              |
| `pnpm: command not found` after changing Node version | Run `corepack enable`. It is needed once per Node version.                                                             |
| `ERR_PNPM_OUTDATED_LOCKFILE` in CI                    | Run `pnpm install` locally and commit `pnpm-lock.yaml`.                                                                |
| Install fails because a package is "too new"          | We wait one day before installing new releases, for safety. Use a slightly older version.                              |
| `ERR_PNPM_IGNORED_BUILDS`                             | The package wants to run an install script. Check what it does, then add it to `allowBuilds` in `pnpm-workspace.yaml`. |
| Import fails with "Cannot find module"                | The package isn't listed in that app's own `package.json`. Add it with `--filter`.                                     |

More on our dependency rules: [README, section 8](README.md#8-dependencies).
