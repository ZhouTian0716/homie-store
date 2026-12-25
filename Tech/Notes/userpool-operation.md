# User pool: managing customers and admins

All accounts live in one **Amazon Cognito user pool** per environment. This note covers the jobs done by hand in the AWS console.

- **Everyone who signs up is a customer.** Customers are in no group.
- **An admin is a user in the `admin` group.** Only someone with AWS access can add them. Nobody can make themselves an admin from the website.
- **Two-step verification is optional for everyone, admins included.** Anyone can turn it on in **My account**. Requiring it for admins is left for a much later stage.

## Find the user pool

1. Sign in to the AWS console and choose the region **Asia Pacific (Sydney) `ap-southeast-2`**.
2. Open **Cognito → User pools**.
3. Open the pool whose ID matches the `UserPoolId` output of the `HomieStore-dev-Auth` stack (**CloudFormation → Stacks → HomieStore-dev-Auth → Outputs**).

Prod has no user pool yet, so it has no sign-in or admin portal. See "Turn on sign-in for prod" below.

## Make someone an admin

1. **They sign up** on the website (person icon, top right → **Create an account**) and confirm their email.
2. **You check the user** in the console: **Users** → open the user. The email is the right one and is verified.
3. **You add them to the group:** on the same page, under **Group memberships**, choose **Add user to group → admin**.
4. **They log out and sign in again.** Groups are read at sign-in, so nothing changes until then.
5. They open `/admin-portal`.

To see who is an admin, open `/admin-portal/users`. That page is read only: changes are made here in the console.

**Last active** on that page is the last sign-in or signed-in visit, accurate to about an hour. Browsing public pages does not count. "–" means not seen since recording began on 2026-12-26. It is saved in the `custom:last_active` attribute by a small function that Cognito runs when it issues tokens (`apps/api/src/triggers/last-active.ts`).

## Remove an admin

1. Open the user and remove them from the `admin` group.
2. **Then sign them out everywhere**, or they can keep using the admin portal for up to an hour. Run the command below. It takes effect within a minute.

```sh
aws cognito-idp admin-user-global-sign-out --region ap-southeast-2 \
  --user-pool-id <UserPoolId> --username <email>
```

If the account may be stolen, or the person should not sign in at all, choose **Disable user access** as well. A disabled user can be enabled again later. Deleting a user cannot be undone, and leaves their files behind: also delete the folder `users/<sub>/` in the user media bucket (the `UserMediaBucket` output of `HomieStore-dev-Media`).

## Common problems

| Problem | What to do |
| --- | --- |
| "The admin portal is for administrators only" | Check the group, then ask them to log out and sign in again |
| No email with the code | Check spam. Signing in again with the right password sends a new code. Cognito's built-in sender allows only about 50 emails a day |
| Forgot the password | **Forgot password?** on the sign-in page |
| Lost the phone with the authenticator app | Confirm it is really them (call them, don't trust an email), then run the command below. They sign in with just their password and can set it up again |

```sh
aws cognito-idp admin-set-user-mfa-preference --region ap-southeast-2 \
  --user-pool-id <UserPoolId> --username <email> \
  --software-token-mfa-settings Enabled=false,PreferredMfa=false
```

## Good habits

- One account per person. Never share an admin account.
- Look through the `admin` group now and then, and remove anyone who no longer needs it.
- Use a strong password that is not used anywhere else: for now it is the only protection on an admin account.
- Protect the AWS console logins with MFA: anyone who can edit the user pool can make themselves an admin.
- **Don't change how people sign in** (`signInAliases`, `signInCaseSensitive`, required attributes in `infra/lib/auth-stack.ts`) once there are real users. AWS replaces the pool, and all accounts are lost.
- Deleting the `HomieStore-dev-Auth` stack deletes all dev accounts. Prod is set up to keep them.

## Turn on sign-in for prod

After testing on dev, remove the `envName === "prod"` check around `AuthStack` in `infra/bin/app.ts` and deploy prod. Public sign-up goes live at the same time. Prod has its own user pool, so everyone signs up again there and admins are added again.

## How it works

1. The website signs in to Cognito directly (`apps/web/src/lib/auth.ts`) and gets a token that lasts one hour and renews itself.
2. It sends the token with every API call.
3. The API checks the token with `aws-jwt-verify`, then the `admin` group, then asks Cognito whether the user is still signed in (`apps/api/src/lib/auth.ts`).
4. Admin features use `adminProcedure` in the API. Hiding a page on the website is not protection.
