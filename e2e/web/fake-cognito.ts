import type { User } from "../../packages/shared/src/schemas/user.js";
import type { Page } from "@playwright/test";
import type { AdminProduct } from "../../packages/shared/src/schemas/catalogue.js";
import { listStockItems } from "../../apps/api/src/modules/stock-items/service.js";

const clientId = "test-client";
const userMediaUrl = "https://user-media.s3.ap-southeast-2.amazonaws.com";
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const createToken = (claims: object) =>
  `${encode({ alg: "RS256" })}.${encode({ exp: 4_000_000_000, iat: 1, sub: "user-1", ...claims })}.x`;

export interface FakeUser {
  isAdmin?: boolean;
  hasMfa?: boolean;
}

/**
 * Turns sign-in on and stands in for Cognito and the admin API, which refuses made-up tokens.
 * The real token checks are tested in apps/api/test/auth.test.ts.
 */
export async function fakeCognito(page: Page, user: FakeUser = {}) {
  const attributes = new Map([["email", "jam@example.com"]]);
  const save = (list: unknown) => {
    for (const { Name, Value } of list as { Name: string; Value: string }[]) {
      if (Value) attributes.set(Name, Value);
      else attributes.delete(Name);
    }
  };
  const calls: { action: string; body: Record<string, unknown> }[] = [];
  const tokens = {
    AccessToken: createToken({
      username: "user-1",
      "cognito:groups": user.isAdmin ? ["admin"] : undefined,
    }),
    IdToken: createToken({ email: "jam@example.com" }),
    RefreshToken: "refresh",
    ExpiresIn: 3600,
    TokenType: "Bearer",
  };

  await page.route("**/config.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `window.homieConfig = ${JSON.stringify({
        apiUrl: "http://localhost:3000",
        demoPage: true,
        userMediaUrl,
        auth: { userPoolId: "ap-southeast-2_Test12345", clientId },
      })};`,
    })
  );

  await page.route("https://cognito-idp.*.amazonaws.com/", (route) => {
    const request = route.request();
    const action = request.headers()["x-amz-target"]?.split(".")[1] ?? "";
    const body = (request.postDataJSON() ?? {}) as Record<string, unknown>;
    calls.push({ action, body });

    const reply = (json: object, status = 200) =>
      route.fulfill({ status, json, headers: { "access-control-allow-origin": "*" } });
    const wrong = (name: string) => reply({ __type: name, message: name }, 400);
    const code = (body.ConfirmationCode ?? body.UserCode) as string | undefined;

    switch (action) {
      case "InitiateAuth":
        return reply({
          ChallengeName: "PASSWORD_VERIFIER",
          ChallengeParameters: {
            SALT: "a1b2c3",
            SRP_B: "a".repeat(700),
            SECRET_BLOCK: "c2VjcmV0",
            USER_ID_FOR_SRP: "user-1",
            USERNAME: "user-1",
          },
        });
      case "RespondToAuthChallenge": {
        const answers = body.ChallengeResponses as Record<string, string>;
        if (body.ChallengeName === "PASSWORD_VERIFIER" && user.hasMfa) {
          return reply({
            ChallengeName: "SOFTWARE_TOKEN_MFA",
            Session: "session",
            ChallengeParameters: {},
          });
        }
        if (answers.SOFTWARE_TOKEN_MFA_CODE && answers.SOFTWARE_TOKEN_MFA_CODE !== "123456") {
          return wrong("CodeMismatchException");
        }
        return reply({ AuthenticationResult: tokens, ChallengeParameters: {} });
      }
      case "GetUser":
        return reply({
          Username: "user-1",
          UserAttributes: [...attributes].map(([Name, Value]) => ({ Name, Value })),
          ...(user.hasMfa && {
            UserMFASettingList: ["SOFTWARE_TOKEN_MFA"],
            PreferredMfaSetting: "SOFTWARE_TOKEN_MFA",
          }),
        });
      case "UpdateUserAttributes":
        save(body.UserAttributes);
        return reply({});
      case "SignUp":
        save(body.UserAttributes);
        return reply({ UserConfirmed: false, UserSub: "user-1" });
      case "AssociateSoftwareToken":
        return reply({ SecretCode: "SECRETKEY" });
      case "VerifySoftwareToken":
        return code === "123456"
          ? reply({ Status: "SUCCESS" })
          : wrong("EnableSoftwareTokenMFAException");
      case "SetUserMFAPreference":
        user.hasMfa = true;
        return reply({});
      case "ConfirmSignUp":
        return code === "123456" ? reply({}) : wrong("CodeMismatchException");
      default: // ForgotPassword, ConfirmForgotPassword, RevokeToken…
        return reply({});
    }
  });

  await page.route("**/v1/trpc/admin.stockItems.list*", (route) => {
    const signedIn = route.request().headers().authorization === `Bearer ${tokens.AccessToken}`;
    return route.fulfill({
      status: signedIn ? 200 : 401,
      headers: { "access-control-allow-origin": "*" },
      json: [{ result: { data: listStockItems() } }],
    });
  });

  const solitaire = {
    productId: "product-1",
    slug: "test-solitaire-ring",
    name: "Test Solitaire Ring",
    nameZh: "测试单钻戒指",
    category: "Rings",
    metals: ["Platinum 950"],
    collection: null,
    status: "published",
    markets: ["AU", "CN"],
    variants: ["6", "7"].map((size) => ({
      variantId: `variant-${size}`,
      sku: `RNG-TEST-PT-${size}`,
      options: `US ${size}`,
      prices: [
        { marketId: "AU", price: { amount: 129900, currency: "AUD" }, source: "base" },
        { marketId: "CN", price: { amount: 600900, currency: "CNY" }, source: "converted" },
      ],
      fulfilment: "stock",
      stock: Number(size),
      weightGrams: 4.2,
    })),
    createdAt: "2026-12-01T00:00:00.000Z",
  } satisfies AdminProduct;
  const cuff = {
    ...solitaire,
    productId: "product-2",
    slug: "test-cuff",
    name: "Test Cuff",
    category: "Bracelets",
    status: "draft",
    markets: ["AU"],
    variants: [
      {
        variantId: "variant-cuff",
        sku: "BRC-TEST-SS-17",
        options: "17 cm",
        prices: [{ marketId: "AU", price: null, source: null }],
        fulfilment: "madeToOrder",
        stock: null,
        weightGrams: null,
      },
    ],
  } satisfies AdminProduct;
  await page.route("**/v1/trpc/admin.products.list*", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: [{ result: { data: [solitaire, cuff] } }],
    })
  );

  const jam = {
    id: "user-1",
    email: "jam@example.com",
    givenName: "Jam",
    familyName: "Lee",
    phone: "+61412345678",
    picture: "users/user-1/profile/picture.jpg",
    type: "Admin",
    status: "Active",
    createdAt: "2026-12-26T00:00:00.000Z",
    lastActiveAt: "2026-12-27T02:30:00.000Z",
  } satisfies User;
  const sam = {
    ...jam,
    id: "user-2",
    email: "sam@example.com",
    givenName: "",
    familyName: "",
    phone: "",
    picture: null,
    type: "Customer",
    lastActiveAt: null,
  } satisfies User;
  await page.route("**/v1/trpc/admin.users.list*", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: [{ result: { data: [jam, sam] } }],
    })
  );

  // The user's files: the API's signed upload link, and S3 itself.
  const file = `${userMediaUrl}/users/user-1/profile/picture.jpg`;
  const uploads: { type: string | undefined; body: Buffer }[] = [];
  const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
  const answerApi = (procedure: string, data: unknown) =>
    page.route(`**/v1/trpc/${procedure}?*`, (route) =>
      route.fulfill({ headers: cors, json: [{ result: { data } }] })
    );
  await answerApi("me.createPictureUpload", {
    url: file,
    path: "users/user-1/profile/picture.jpg",
  });
  await answerApi("me.deletePicture", null);
  await page.route(`${file}*`, (route) => {
    const request = route.request();
    if (request.method() === "PUT") {
      uploads.push({
        type: request.headers()["content-type"],
        body: request.postDataBuffer() ?? Buffer.alloc(0),
      });
      return route.fulfill({ headers: cors });
    }
    return route.fulfill({ contentType: "image/jpeg", body: uploads.at(-1)?.body });
  });

  return { calls, attributes, uploads };
}

/** Signs in through the page, as a user would. */
export async function signIn(page: Page, user: FakeUser = {}) {
  await page.getByLabel("Email").fill("jam@example.com");
  await page.getByLabel("Password").fill("Correct1Horse");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  if (user.hasMfa) {
    await page.getByLabel("6-digit code").fill("123456");
    await page.getByRole("button", { name: "Continue" }).click();
  }
}
