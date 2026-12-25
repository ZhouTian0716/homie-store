# Release commands

Run everything from the repo root. A deploy uploads whatever is checked out and built, so check your branch first.

| Environment | Branch | URL                                     |
| ----------- | ------ | --------------------------------------- |
| `dev`       | `dev`  | <https://d368pbbt06kv8d.cloudfront.net> |
| `prod`      | `main` | <https://dpbx60880bms7.cloudfront.net>  |

## 1. Deploy to dev

```sh
git checkout dev
git status                # should be clean
nvm use
pnpm install
pnpm deploy:dev           # builds, then deploys
```

Check the dev site before going further.

## 2. Merge dev into main

Run the checks on `dev`, then push it:

```sh
pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm check:locales && pnpm synth
git push origin dev
```

Merge:

```sh
git checkout main
git pull
git merge dev
git push origin main
```

Or open a pull request from `dev` to `main` on GitHub and merge it there. This also runs the checks in CI before the merge.

## 3. Release main to prod

```sh
git checkout main
git pull
git status                # should be clean and up to date with origin/main
nvm use
pnpm install
pnpm test
pnpm --filter @homie/web build
```

Preview the AWS changes (deploys nothing):

```sh
pnpm --filter @homie/infra exec cdk diff -c env=prod "HomieStore-prod-*"
```

Stop if the diff removes or replaces something you didn't expect, especially the bucket or the CloudFront distribution. Otherwise deploy:

```sh
pnpm --filter @homie/infra deploy:prod
```

`deploy:prod` does not build the web app. If you skip the build, it uploads the old one.

Open the prod site and check the change is live.

Then tag the commit, so you can find it again if you need to roll back:

```sh
git tag "prod-$(date +%Y-%m-%d-%H%M)"
git push origin --tags
```

## 4. Go back to dev

```sh
git checkout dev
git merge main            # picks up anything merged on GitHub
git push origin dev
```

## 5. Roll back prod

Use this when a release breaks the prod site. Rolling back means building the last good version and deploying it again. Restore the site first, then fix `main`.

### Step 1: Find the last good version

```sh
git fetch --tags
git tag -l "prod-*" --sort=-creatordate    # newest first; the top one may be the broken release
git log --oneline -10 origin/main          # if the release wasn't tagged
```

### Step 2: Deploy that version

Replace `<good-version>` with the tag or commit ID.

```sh
git status                                 # must be clean; commit or stash first
git switch --detach <good-version>
nvm use
pnpm install --frozen-lockfile
pnpm --filter @homie/web build
pnpm --filter @homie/infra exec cdk diff -c env=prod "HomieStore-prod-*"
```

This also takes the AWS setup back to that version. If only the website changed, the diff shows just the `DeployAssets` and `DeployRoot` resources. Stop if it removes or replaces the bucket or the CloudFront distribution. Otherwise deploy:

```sh
pnpm --filter @homie/infra deploy:prod
```

Open the prod site and check it works. The deploy clears the CDN cache, so a hard refresh is enough.

### Step 3: Undo the bad change on main

Until you do this, `main` still has the bad change and the next release will put it back on prod.

```sh
git switch main
git pull
git log --oneline -10                      # find the bad commit
git revert <bad-commit>                    # for a merge commit: git revert -m 1 <merge-commit>
git push origin main
```

`git revert` adds a new commit that undoes the old one. Don't use `git reset` with a force push on `main`: it rewrites shared history.

### Step 4: Bring the revert into dev

```sh
git switch dev
git merge main
git push origin dev
```

This removes the bad change from `dev` too. To bring it back and fix it there, run `git revert <revert-commit>` on `dev`, add the fix, then release as normal.

### If the deploy itself fails

CloudFormation normally undoes a failed update by itself. Check the state before trying again:

```sh
aws cloudformation describe-stacks --region ap-southeast-2 --stack-name HomieStore-prod-Web --query "Stacks[0].StackStatus" --output text
```

| Status                     | What to do                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| `UPDATE_COMPLETE`          | The last deploy worked. If the site is broken, follow the steps above.                      |
| `UPDATE_ROLLBACK_COMPLETE` | AWS settings are back to the previous version. Check the site, fix the error, deploy again. |
| `..._IN_PROGRESS`          | Wait for it to finish.                                                                      |
| `UPDATE_ROLLBACK_FAILED`   | Find the cause in the CloudFormation console (stack → Events) before running anything else. |

A failed deploy may already have uploaded some website files, so always check the site. If it is broken, deploy the last good version (step 2).

**Never run `cdk destroy` on prod to fix a bad release.** It deletes the CloudFront distribution, and the prod URL is lost for good.
