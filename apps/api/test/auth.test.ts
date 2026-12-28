import { expect } from "@playwright/test";
import { buildSeed } from "../seed/build.js";
import { app } from "../src/app.js";
import { test } from "./console.js";
import { fakeTable, restoreTable } from "./fake-table.js";
import { invoke } from "./invoke.js";
import { attacker, clientId, createToken, trustTestTokens } from "./tokens.js";

const listProducts = (token?: string) =>
  invoke(app, "GET", "/v1/trpc/admin.products.list", {
    headers: token ? { authorization: `Bearer ${token}` } : {},
  });

const seed = buildSeed();
const realFetch = globalThis.fetch;
let getUserCalls = 0;

/** Stands in for Cognito's GetUser call. */
function mockCognito(status: number, body: unknown) {
  globalThis.fetch = async () => {
    getUserCalls += 1;
    return Response.json(body, { status });
  };
}

test.beforeEach(() => {
  trustTestTokens();
  fakeTable(seed);
  getUserCalls = 0;
  mockCognito(200, {});
});

test.afterEach(() => {
  globalThis.fetch = realFetch;
  restoreTable();
});

test.describe("admin access", () => {
  test("lets an admin in, and asks Cognito only once", async () => {
    const token = createToken();
    const res = await listProducts(token);
    expect(res.statusCode).toBe(200);
    expect((res.json as { result: { data: unknown[] } }).result.data).toHaveLength(50);
    await listProducts(token);
    expect(getUserCalls).toBe(1);
  });

  test("refuses customers", async () => {
    expect((await listProducts(createToken({ "cognito:groups": undefined }))).statusCode).toBe(403);
    expect((await listProducts(createToken({ "cognito:groups": ["vip"] }))).statusCode).toBe(403);
    expect(getUserCalls).toBe(0);
  });

  test("refuses an admin who was signed out or disabled in Cognito", async () => {
    mockCognito(400, { __type: "NotAuthorizedException" });
    expect((await listProducts(createToken())).statusCode).toBe(401);
  });

  test("does not let anyone in when Cognito fails", async ({ logged }) => {
    mockCognito(500, { __type: "InternalErrorException" });
    expect((await listProducts(createToken())).statusCode).toBe(500);
    expect(logged.error[0]).toContain("GetUser failed");
  });

  const now = Math.floor(Date.now() / 1000);
  const badTokens = {
    "no token": undefined,
    "not a token": "hello",
    "signed by someone else": createToken({}, attacker.privateKey),
    expired: createToken({ exp: now - 10 }),
    "from another user pool": createToken({
      iss: "https://cognito-idp.ap-southeast-2.amazonaws.com/ap-southeast-2_Other1234",
    }),
    "for another app": createToken({ client_id: "other" }),
    "an ID token": createToken({ token_use: "id", aud: clientId }),
  };
  for (const [name, token] of Object.entries(badTokens)) {
    test(`refuses a bad token: ${name}`, async () => {
      expect((await listProducts(token)).statusCode).toBe(401);
    });
  }

  test("public calls ignore a bad token", async () => {
    const res = await invoke(app, "GET", "/v1/trpc/demo.get", {
      headers: { authorization: "Bearer expired" },
    });
    expect(res.statusCode).toBe(200);
  });
});
