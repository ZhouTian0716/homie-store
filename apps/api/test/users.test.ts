import {
  CognitoIdentityProviderClient,
  ListUsersCommand,
  ListUsersInGroupCommand,
  type UserType,
} from "@aws-sdk/client-cognito-identity-provider";
import { expect, test } from "@playwright/test";
import { app } from "../src/app.js";
import { invoke } from "./invoke.js";
import { createToken, trustTestTokens } from "./tokens.js";

function cognitoUser(id: string, day: number, attributes = {}, more: Partial<UserType> = {}) {
  return {
    Username: id,
    Enabled: true,
    UserStatus: "CONFIRMED",
    UserCreateDate: new Date(Date.UTC(2026, 11, day)),
    Attributes: Object.entries({ sub: id, email: `${id}@example.com`, ...attributes }).map(
      ([Name, Value]) => ({ Name, Value: String(Value) })
    ),
    ...more,
  } satisfies UserType;
}

const firstPage = [
  cognitoUser("jam", 1, {
    given_name: "Jam",
    family_name: "Lee",
    phone_number: "+61412345678",
    gender: "female",
    "custom:last_active": "2026-12-20T10:00:00.000Z",
    picture: "users/jam/profile/picture.jpg",
  }),
  cognitoUser("sam", 2, { picture: "users/jam/profile/picture.jpg" }, { Enabled: false }),
];
const secondPage = [cognitoUser("kim", 3, {}, { UserStatus: "UNCONFIRMED" })];

const realSend = CognitoIdentityProviderClient.prototype.send;
const realFetch = globalThis.fetch;

test.beforeEach(() => {
  trustTestTokens();
  globalThis.fetch = async () => Response.json({}); // the "still signed in" check
  CognitoIdentityProviderClient.prototype.send = (async (command: unknown) => {
    if (command instanceof ListUsersInGroupCommand) return { Users: [firstPage[0]] };
    if (command instanceof ListUsersCommand) {
      return command.input.PaginationToken
        ? { Users: secondPage }
        : { Users: firstPage, PaginationToken: "page-2" };
    }
    throw new Error("Unexpected command");
  }) as typeof realSend;
});

test.afterEach(() => {
  CognitoIdentityProviderClient.prototype.send = realSend;
  globalThis.fetch = realFetch;
});

const list = (groups?: string[]) =>
  invoke(app, "GET", "/v1/trpc/admin.users.list", {
    headers: { authorization: `Bearer ${createToken({ "cognito:groups": groups })}` },
  });

test.describe("user list", () => {
  test("returns all pages, newest first, with each user's type and status", async () => {
    const res = await list(["admin"]);
    const { data } = (res.json as { result: { data: Record<string, unknown>[] } }).result;
    expect(data.map(({ id, type, status }) => [id, type, status])).toEqual([
      ["kim", "Customer", "Email not confirmed"],
      ["sam", "Customer", "Disabled"],
      ["jam", "Admin", "Active"],
    ]);
    // Exactly these fields: details the list doesn't need, such as gender, stay in Cognito.
    expect(data[2]).toEqual({
      id: "jam",
      email: "jam@example.com",
      givenName: "Jam",
      familyName: "Lee",
      phone: "+61412345678",
      picture: "users/jam/profile/picture.jpg",
      type: "Admin",
      status: "Active",
      createdAt: "2026-12-01T00:00:00.000Z",
      lastActiveAt: "2026-12-20T10:00:00.000Z",
    });
  });

  test("ignores a picture that is not the user's own", async () => {
    const res = await list(["admin"]);
    const { data } = (res.json as { result: { data: Record<string, unknown>[] } }).result;
    expect(data[1]).toMatchObject({ id: "sam", picture: null, lastActiveAt: null });
  });

  test("is for admins only", async () => {
    expect((await list()).statusCode).toBe(403);
  });
});
