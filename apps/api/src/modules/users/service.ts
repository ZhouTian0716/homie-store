import {
  CognitoIdentityProviderClient,
  paginateListUsers,
  paginateListUsersInGroup,
  type UserType,
} from "@aws-sdk/client-cognito-identity-provider";
import { toIso } from "@homie/shared/dates";
import { userSchema, type User } from "@homie/shared/schemas/user";
import { userMediaPath } from "../../lib/user-media.js";

const client = new CognitoIdentityProviderClient({
  region: process.env.AWS_REGION ?? "ap-southeast-2",
});

/**
 * Every user, newest first. Cognito's user list says nothing about groups, so the admins are
 * looked up separately. Cognito returns 60 users per call: fine for hundreds, not for many
 * thousands (Tech Stack D20).
 */
export async function listUsers(): Promise<User[]> {
  const UserPoolId = process.env.COGNITO_USER_POOL_ID;
  const [users, admins] = await Promise.all([
    collect(paginateListUsers({ client }, { UserPoolId, Limit: 60 })),
    collect(paginateListUsersInGroup({ client }, { UserPoolId, GroupName: "admin", Limit: 60 })),
  ]);
  const adminNames = new Set(admins.map(({ Username }) => Username));
  return users
    .map((user) => toUser(user, adminNames.has(user.Username)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function collect(pages: AsyncIterable<{ Users?: UserType[] }>) {
  const users: UserType[] = [];
  for await (const page of pages) users.push(...(page.Users ?? []));
  return users;
}

function toUser(user: UserType, isAdmin: boolean): User {
  const attributes = Object.fromEntries(
    (user.Attributes ?? []).map(({ Name, Value }) => [Name, Value])
  );
  const id = attributes.sub ?? "";
  const picturePath = userMediaPath.picture(id);
  return {
    id,
    email: attributes.email ?? "",
    givenName: attributes.given_name ?? "",
    familyName: attributes.family_name ?? "",
    phone: attributes.phone_number ?? "",
    // Users can write this attribute themselves, so accept only their own picture.
    picture: attributes.picture === picturePath ? picturePath : null,
    type: isAdmin ? "Admin" : "Customer",
    status: toStatus(user),
    createdAt: toIso(user.UserCreateDate ?? 0),
    // Saved by triggers/last-active.ts.
    lastActiveAt: userSchema.shape.lastActiveAt.catch(null).parse(attributes["custom:last_active"]),
  };
}

function toStatus({ Enabled, UserStatus }: UserType): User["status"] {
  if (Enabled === false) return "Disabled";
  switch (UserStatus) {
    case "UNCONFIRMED":
      return "Email not confirmed";
    case "RESET_REQUIRED":
    case "FORCE_CHANGE_PASSWORD":
      return "Password reset needed";
    default:
      return "Active";
  }
}
