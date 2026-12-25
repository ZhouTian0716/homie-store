import { expect, test } from "@playwright/test";
import { fakeCognito, signIn } from "./fake-cognito.js";

test("a visitor signs up, confirms the email and is signed in", async ({ page }) => {
  const { calls, attributes } = await fakeCognito(page);
  await page.goto("/en-au");
  await page.getByRole("link", { name: "My account" }).click();
  await page.getByRole("button", { name: "Create an account" }).click();

  await page.getByLabel("First name").fill("Jam");
  await page.getByLabel("Last name").fill("Lee");
  await page.getByLabel("Email").fill("jam@example.com");
  await page.getByLabel("New password").fill("short");
  await page.getByRole("button", { name: "Add phone, gender and address" }).click();
  await page.getByLabel("Phone").fill("0412 345 678");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByLabel("New password")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Phone")).toHaveAttribute("aria-invalid", "true");
  expect(calls).toHaveLength(0);

  await page.getByLabel("Phone").fill("+61 412 345 678");
  await page.getByLabel("New password").fill("Correct1Horse");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("we sent to jam@example.com")).toBeVisible();
  await page.getByLabel("6-digit code").fill("000000");
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("That code is not right")).toBeVisible();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Confirm" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "My account" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Admin portal" })).toHaveCount(0);
  await expect(page.getByLabel("Phone")).toHaveValue("+61412345678");
  // Blank details are left out: Cognito refuses them at sign-up.
  expect(Object.fromEntries(attributes)).toEqual({
    email: "jam@example.com",
    locale: "en-AU",
    given_name: "Jam",
    family_name: "Lee",
    phone_number: "+61412345678",
  });
});

test("a forgotten password can be reset", async ({ page }) => {
  const { calls } = await fakeCognito(page);
  await page.goto("/en-au/account");
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByLabel("Email").fill("jam@example.com");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByLabel("New password").fill("Correct1Horse");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "My account" })).toBeVisible();
  expect(calls.map(({ action }) => action)).toContain("ConfirmForgotPassword");
});

test("the account page is translated", async ({ page }) => {
  await fakeCognito(page);
  await page.goto("/zh-cn/account");
  await expect(page.getByRole("heading", { level: 1, name: "登录" })).toBeVisible();
});

test("sites without a user pool have no sign-in or admin portal", async ({ page }) => {
  await page.route("**/config.js", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: 'window.homieConfig = { apiUrl: "https://api.example", demoPage: false };',
    })
  );
  await page.goto("/en-au/account");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(page.getByRole("link", { name: "My account" })).toHaveCount(0);
  await page.goto("/admin-portal");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("a customer cannot open the admin portal", async ({ page }) => {
  await fakeCognito(page);
  await page.goto("/admin-portal");
  await signIn(page);
  await expect(page.getByText("for administrators only")).toBeVisible();
  await expect(page).toHaveURL("/en-au/account");
});

test("an admin gets in without two-step verification", async ({ page }) => {
  await fakeCognito(page, { isAdmin: true });
  await page.goto("/admin-portal");
  await signIn(page);
  await expect(page.getByRole("heading", { level: 1, name: "Admin portal" })).toBeVisible();
});

test("a user can turn on two-step verification, and is then asked for a code", async ({ page }) => {
  await fakeCognito(page);
  await page.goto("/en-au/account");
  await signIn(page);
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText("SECRETKEY")).toBeVisible();
  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText("Two-step verification is on.")).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await signIn(page, { hasMfa: true });
  await expect(page.getByText("Two-step verification is on.")).toBeVisible();
});

test("a user updates and clears their details", async ({ page }) => {
  const { attributes } = await fakeCognito(page);
  attributes.set("given_name", "Jam").set("family_name", "Lee").set("gender", "female");
  await page.goto("/en-au/account");
  await signIn(page);

  await page.getByLabel("Gender").selectOption("");
  await page.getByLabel("City or suburb").fill("Sydney");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.getByLabel("Street address")).toHaveAttribute("aria-invalid", "true");

  await page.getByLabel("Street address").fill("1 King St");
  await page.getByLabel("Country").selectOption("Australia");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.getByText("Your details are saved.")).toBeVisible();
  expect(attributes.has("gender")).toBe(false);

  await page.reload();
  await expect(page.getByLabel("Street address")).toHaveValue("1 King St");
  await expect(page.getByLabel("Country")).toHaveValue("AU");
});

test("a user adds and removes a picture", async ({ page }) => {
  const { attributes, uploads } = await fakeCognito(page);
  await page.goto("/en-au/account");
  await signIn(page);
  const picker = page.locator('input[type="file"]');

  await picker.setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("not an image"),
  });
  await expect(page.getByText("Could not upload that picture")).toBeVisible();
  expect(uploads).toHaveLength(0);

  // Any photo the browser can open works: here, a screenshot of the page.
  await picker.setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: await page.screenshot(),
  });
  await expect(page.getByRole("img", { name: "Your picture" })).toBeVisible();
  expect(uploads[0]?.type).toBe("image/jpeg");
  expect(uploads[0]?.body.subarray(0, 2).toString("hex")).toBe("ffd8"); // a real JPEG
  expect(attributes.get("picture")).toBe("users/user-1/profile/picture.jpg");

  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Add a picture")).toBeVisible();
  expect(attributes.has("picture")).toBe(false);
});
