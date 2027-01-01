import { expect, test, type Page } from "@playwright/test";
import { fakeCognito, signIn } from "./fake-cognito.js";

const admin = { isAdmin: true };
const emptyText = { type: "doc", content: [{ type: "paragraph" }] };

let products: Awaited<ReturnType<typeof fakeCognito>>["products"];

test.beforeEach(async ({ page }) => {
  ({ products } = await fakeCognito(page, { ...admin }));
});

test("opens products from the sidebar and searches them", async ({ page }) => {
  await page.goto("/admin-portal");
  await signIn(page, admin);
  await expect(page.getByRole("heading", { level: 1, name: "Admin portal" })).toBeVisible();

  await page
    .getByRole("navigation", { name: "Admin" })
    .getByRole("link", { name: "Products" })
    .click();
  await expect(page).toHaveURL("/admin-portal/products");
  await expect(page.getByText("1-3 of 3")).toBeVisible();

  await page.getByRole("searchbox", { name: "Search products" }).fill("necklace");
  await expect(page.getByText("1-1 of 1")).toBeVisible();
});

test("toggles sub pages from the sidebar, and only those navigate", async ({ page }) => {
  await page.goto("/admin-portal");
  await signIn(page, admin);
  const sidebar = page.getByRole("navigation", { name: "Admin" });
  const settings = sidebar.getByRole("button", { name: "Settings" });
  const policies = sidebar.getByRole("link", { name: "Policies" });
  await expect(policies).toHaveCount(0);

  await settings.click();
  await expect(policies).toBeVisible();
  await expect(page).toHaveURL("/admin-portal");
  await settings.click();
  await expect(policies).toHaveCount(0);

  // The icon-only sidebar expands to show them.
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await settings.click();
  await policies.click();
  await expect(page).toHaveURL("/admin-portal/settings/policies");
  await expect(policies).toHaveAttribute("aria-current", "page");
});

test("shows a product's variants, and finds products by SKU", async ({ page }) => {
  await page.goto("/admin-portal/products");
  await signIn(page, admin);
  const ring = page.getByRole("row", { name: /Test Solitaire Ring/ });
  await expect(ring).toContainText("$1,299");
  await expect(ring).toContainText("¥6,009");

  await ring.getByRole("button", { name: "Expand" }).click();
  const variants = page.getByRole("table", { name: "Variants of Test Solitaire Ring" });
  await expect(variants.getByRole("row", { name: /RNG-TEST-PT-7/ })).toContainText("Ready stock");
  await page.getByRole("searchbox", { name: "Search variants" }).fill("RNG-TEST-PT-7");
  await expect(variants.getByRole("row", { name: /RNG-TEST-PT-6/ })).toHaveCount(0);
  await expect(variants.getByRole("row", { name: /RNG-TEST-PT-7/ })).toBeVisible();

  await page.getByRole("searchbox", { name: "Search products" }).fill("BRC-TEST-SS");
  await expect(page.getByText("1-1 of 1")).toBeVisible();
  await expect(page.getByRole("row", { name: /Test Cuff/ })).toContainText("On request");
});

test("copies a product's ID", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/admin-portal/products");
  await signIn(page, admin);
  const copy = page.getByRole("button", { name: "Copy ID of Test Cuff" });
  await copy.hover();
  await expect(page.getByRole("tooltip", { name: "Click to copy" })).toBeVisible();
  await copy.click();
  await expect(page.getByRole("tooltip", { name: "Copied to clipboard" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("product-2");
});

test("shows the cover picture of products that have one", async ({ page }) => {
  await page.goto("/admin-portal/products");
  await signIn(page, admin);
  const pictureOf = (name: RegExp) => page.getByRole("row", { name }).locator("img");
  await expect(pictureOf(/Test Solitaire Ring/)).toHaveAttribute("src", /[^/]\/front\.jpg$/);
  await expect(pictureOf(/Test Cuff/)).toHaveCount(0); // no pictures or videos
  await expect(pictureOf(/Test Necklace/)).toHaveCount(0); // the cover is a video
});

test("shows the cover picture of variants that have one", async ({ page }) => {
  await page.goto("/admin-portal/products");
  await signIn(page, admin);
  await page
    .getByRole("row", { name: /Test Solitaire Ring/ })
    .getByRole("button", { name: "Expand" })
    .click();
  const variants = page.getByRole("table", { name: "Variants of Test Solitaire Ring" });
  const pictureOf = (name: RegExp) => variants.getByRole("row", { name }).locator("img");
  await expect(pictureOf(/RNG-TEST-PT-6/)).toHaveAttribute("src", /[^/]\/size-6\.jpg$/);
  await expect(variants.getByRole("row", { name: /RNG-TEST-PT-7/ })).toBeVisible();
  await expect(pictureOf(/RNG-TEST-PT-7/)).toHaveCount(0);
});

test("rows can be selected once the select column is shown", async ({ page }) => {
  await page.goto("/admin-portal/products");
  await signIn(page, admin);
  const ring = page.getByRole("row", { name: /Test Solitaire Ring/ });
  await expect(ring).toBeVisible();
  await expect(ring.getByRole("checkbox")).toHaveCount(0);

  await page.getByRole("button", { name: "Show/Hide columns" }).click();
  await page.getByRole("menuitem", { name: "Select" }).getByRole("switch").click();
  await page.keyboard.press("Escape");
  await expect(ring.getByRole("checkbox")).not.toBeChecked();
  await ring.getByRole("checkbox").check();
  await expect(page.getByText("1 of 3 row(s) selected")).toBeVisible();
});

async function openEditPage(page: Page, product: string) {
  await page.goto("/admin-portal/products");
  await signIn(page, admin);
  await page.getByRole("link", { name: `Edit ${product}` }).click();
  await expect(page).toHaveURL(/\/admin-portal\/products\/[^/]+\/edit$/);
  return page.getByRole("form", { name: "Edit product" });
}

/** Stands in for a save in the API, and collects what the page sends. */
async function fakeSave(page: Page, procedure: string, answer: object, status = 200) {
  const sent: unknown[] = [];
  await page.route(`**/v1/trpc/admin.products.${procedure}?*`, (route) => {
    if (route.request().method() === "POST") sent.push(route.request().postDataJSON()["0"]);
    return route.fulfill({
      status,
      headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" },
      json: [answer],
    });
  });
  return sent;
}

test("edits a product and its pictures and videos", async ({ page }) => {
  const renamed = {
    ...products.solitaire,
    name: "Renamed Ring",
    status: "draft",
    updatedAt: "2026-12-06T00:00:00.000Z",
  };
  const saved = await fakeSave(page, "update", { result: { data: renamed } });
  const form = await openEditPage(page, "Test Solitaire Ring");
  await form.getByLabel("Name", { exact: true }).fill("Renamed Ring");
  const description = form.getByLabel("Short description", { exact: true });
  await expect(description).toHaveValue("A test piece.");
  await description.fill("A renamed piece.");
  await form.getByRole("combobox", { name: "Status" }).click();
  await page.getByRole("option", { name: "Draft" }).click();

  // Add a picture and describe it. The Chinese text needs an English one.
  await form.getByLabel("Add pictures or videos").setInputFiles({
    name: "side.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64"
    ),
  });
  const added = form.getByRole("group", { name: "Picture 3" });
  await added.getByLabel("Chinese description").fill("侧面");
  await form.getByRole("button", { name: "Confirm" }).click();
  await expect(added.getByText("Needed if there is a Chinese one")).toBeVisible();
  await added.getByLabel("Description", { exact: true }).fill("Side view");

  // Removing the cover passes it on.
  await form
    .getByRole("group", { name: "Picture 1" })
    .getByRole("button", { name: "Remove" })
    .click();
  await expect(
    form.getByRole("group", { name: "Video 1" }).getByRole("radio", { name: "Cover" })
  ).toBeChecked();
  await form
    .getByRole("group", { name: "Picture 2" })
    .getByRole("radio", { name: "Cover" })
    .check();

  await form.getByRole("button", { name: "Confirm" }).click();
  await expect(page).toHaveURL("/admin-portal/products");
  expect(saved).toEqual([
    {
      productId: "product-1",
      updatedAt: "2026-12-01T00:00:00.000Z",
      name: "Renamed Ring",
      nameZh: "测试单钻戒指",
      description: "A renamed piece.",
      descriptionZh: "测试商品。",
      status: "draft",
      media: [
        { type: "video", path: "worn.mp4", isCover: false },
        {
          type: "image",
          path: "new.jpg",
          description: { en: "Side view", "zh-CN": "侧面" },
          isCover: true,
        },
      ],
      content: {
        en: { text: emptyText, publish: false },
        "zh-CN": { text: emptyText, publish: false },
      },
    },
  ]);
  // Just saved, so it is now the first row. Loading the list again could bring back the old one.
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("row").nth(1)).toContainText(/Renamed Ring.*Draft/);
});

test("replaces a file, and going back changes nothing", async ({ page }) => {
  const form = await openEditPage(page, "Test Solitaire Ring");
  const front = form.getByRole("group", { name: "Picture 1" });
  await front.getByLabel("Replace").setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("hello"),
  });
  await expect(form.getByText("notes.txt is not a picture")).toBeVisible();
  await front.getByLabel("Replace").setInputFiles({
    name: "clip.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from("video"),
  });
  const replaced = form.getByRole("group", { name: "Video 1" });
  await expect(replaced.locator("video")).toHaveAttribute("src", /new\.jpg$/);
  await expect(replaced.getByLabel("Description", { exact: true })).toHaveValue("Front view");
  await form.getByLabel("Name", { exact: true }).fill("Changed");
  // Asks first, because there are changes.
  page.once("dialog", (question) => void question.dismiss());
  await form.getByRole("button", { name: "Back" }).click();
  await expect(form.getByLabel("Name", { exact: true })).toHaveValue("Changed");
  page.once("dialog", (question) => void question.accept());
  await form.getByRole("button", { name: "Back" }).click();
  await expect(page).toHaveURL("/admin-portal/products");
  await expect(page.getByRole("row", { name: /Test Solitaire Ring/ })).toBeVisible();
});

test("edits a product's content in both languages, with images", async ({ page }) => {
  const saved = await fakeSave(page, "update", { result: { data: products.solitaire } });
  const path = "stores/jewellery/products/PRODUCT1/size-chart.svg";
  await page.route("**/v1/trpc/admin.products.createContentImageUpload?*", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" },
      json: [{ result: { data: { url: `https://product-media.example.com/${path}`, path } } }],
    })
  );
  const form = await openEditPage(page, "Test Solitaire Ring");
  const english = form.getByRole("textbox", { name: "English content" });
  await english.click();
  await page.keyboard.type("Made by hand");
  await form
    .getByRole("tabpanel", { name: "English" })
    .locator('input[type="file"]')
    .setInputFiles({
      name: "size-chart.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'),
    });
  await expect(english.locator("img")).toHaveAttribute("src", new RegExp(path));

  await form.getByRole("tab", { name: "Chinese" }).click();
  await expect(english).toBeHidden();
  await form.getByRole("textbox", { name: "Chinese content" }).click();
  await page.keyboard.type("手工制作");
  await form.getByRole("tab", { name: "English" }).click();
  await expect(english).toContainText("Made by hand");

  // Only the English text goes live.
  await expect(form.getByRole("tab", { name: "English" })).toContainText("Unsaved changes");
  await form.getByLabel("Publish the English content when I confirm").check();
  await form.getByRole("button", { name: "Confirm" }).click();
  await expect(page).toHaveURL("/admin-portal/products");
  const { content } = saved[0] as {
    content: Record<"en" | "zh-CN", { text: object; publish: boolean }>;
  };
  expect([content.en.publish, content["zh-CN"].publish]).toEqual([true, false]);
  expect(JSON.stringify(content.en)).toContain("Made by hand");
  expect(JSON.stringify(content.en)).toContain(path);
  expect(JSON.stringify(content["zh-CN"])).toContain("手工制作");
});

test("shows which content is published, and can publish a saved draft", async ({ page }) => {
  const saved = await fakeSave(page, "update", { result: { data: products.solitaire } });
  const [first, second] = ["2026-12-01T00:00:00.000Z", "2026-12-02T00:00:00.000Z"];
  const detail = {
    product: products.solitaire,
    description: "A test piece.",
    descriptionZh: "",
    content: {
      en: { text: emptyText, updatedAt: first, publishedAt: first },
      "zh-CN": { text: emptyText, updatedAt: second, publishedAt: first },
    },
  };
  await page.route("**/v1/trpc/admin.products.get?*", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: [{ result: { data: detail } }],
    })
  );
  const form = await openEditPage(page, "Test Solitaire Ring");
  await expect(form.getByRole("tab", { name: "English" })).toContainText("Published");
  await expect(form.getByLabel("Publish the English content when I confirm")).toBeDisabled();

  const chinese = form.getByRole("tab", { name: "Chinese" });
  await expect(chinese).toContainText("Draft not published");
  await chinese.click();
  await form.getByLabel("Publish the Chinese content when I confirm").check();
  await form.getByRole("button", { name: "Confirm" }).click();
  await expect(page).toHaveURL("/admin-portal/products");
  expect(saved).toMatchObject([
    { content: { en: { publish: false }, "zh-CN": { publish: true } } },
  ]);
});

test("says so when someone else changed the product first", async ({ page }) => {
  const message = "Someone else changed this product after you opened it.";
  await fakeSave(
    page,
    "update",
    { error: { message, code: -32009, data: { code: "CONFLICT" } } },
    409
  );
  const form = await openEditPage(page, "Test Solitaire Ring");
  await expect(form.getByRole("button", { name: "Confirm" })).toBeDisabled(); // nothing changed
  await form.getByLabel("Name", { exact: true }).fill("Changed");
  await form.getByRole("button", { name: "Confirm" }).click();
  await expect(form.getByText(message)).toBeVisible();
});

test("a product's edit page opens from its address, or says the product does not exist", async ({
  page,
}) => {
  await page.goto("/admin-portal/products/product-2/edit");
  await signIn(page, admin);
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Test Cuff");
  await page.goto("/admin-portal/products/unknown/edit");
  await expect(page.getByText("This product does not exist.")).toBeVisible();
  await page.getByRole("link", { name: "Back" }).click();
  await expect(page).toHaveURL("/admin-portal/products");
});

test("the most recently updated products come first, counting their variants", async ({ page }) => {
  await page.goto("/admin-portal/products");
  await signIn(page, admin);
  await expect(page.getByRole("row").nth(1)).toContainText("Test Cuff");
});

test("adds a product with its first variant", async ({ page }) => {
  const created = { ...products.cuff, productId: "product-9", name: "Plain Band" };
  const saved = await fakeSave(page, "create", { result: { data: created } });
  await page.goto("/admin-portal/products");
  await signIn(page, admin);
  await page.getByRole("button", { name: "New product" }).click();
  const dialog = page.getByRole("dialog", { name: "New product" });
  const choose = async (label: string, option: string) => {
    await dialog.getByRole("combobox", { name: label }).click();
    await page.getByRole("option", { name: option }).click();
  };

  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByText("Enter a name, up to 200 characters")).toBeVisible();

  await dialog.getByLabel("Name", { exact: true }).fill("Plain Band No. 1");
  await expect(dialog.getByLabel("Web address")).toHaveValue("plain-band-no-1");
  await dialog.getByLabel("Short description", { exact: true }).fill("A plain band.");
  await choose("Category", "Rings");
  await choose("Metal", "Platinum 950");
  await dialog.getByLabel("Total carats").fill("0.5");
  await choose("Ring size", "Differs between variants");
  // Now the first variant asks for its size.
  await dialog.getByRole("combobox", { name: "Ring size" }).last().click();
  await page.getByRole("option", { name: "US 7" }).click();
  await dialog.getByLabel("SKU").fill("rng-plain-7");
  await dialog.getByLabel("Base price (AUD)").fill("19.99");
  await dialog.getByLabel("In stock").fill("4");
  await dialog.getByRole("button", { name: "Save" }).click();

  await expect(dialog).toBeHidden();
  expect(saved).toEqual([
    {
      name: "Plain Band No. 1",
      nameZh: "",
      slug: "plain-band-no-1",
      description: "A plain band.",
      descriptionZh: "",
      categoryId: "rings",
      markets: ["AU", "CN"],
      attributes: { metal: "platinum-950", diamondCarat: 0.5 },
      minOrderQty: 1,
      leadTimeDays: 30,
      variant: {
        sku: "RNG-PLAIN-7",
        optionValues: { ringSize: "7" },
        basePrice: { amount: 1999, currency: "AUD" },
        prices: [],
        fulfilment: "stock",
        stock: 4,
        weightGrams: null,
        media: [],
      },
    },
  ]);
  await expect(page.getByRole("row", { name: /Plain Band/ })).toBeVisible();
});

test("adds and edits a variant", async ({ page }) => {
  const { solitaire } = products;
  const [six, seven] = solitaire.variants;
  const eight = { ...six!, variantId: "variant-8", sku: "RNG-TEST-PT-8", options: "US 8" };
  const added = await fakeSave(page, "createVariant", {
    result: { data: { ...solitaire, variants: [six, seven, eight] } },
  });
  const edited = await fakeSave(page, "updateVariant", {
    result: { data: { ...solitaire, variants: [{ ...six, stock: 55 }, seven, eight] } },
  });
  await page.goto("/admin-portal/products");
  await signIn(page, admin);
  await page
    .getByRole("row", { name: /Test Solitaire Ring/ })
    .getByRole("button", { name: "Expand" })
    .click();
  const variants = page.getByRole("table", { name: "Variants of Test Solitaire Ring" });

  await page.getByRole("button", { name: "New variant" }).click();
  const create = page.getByRole("dialog", { name: "New variant" });
  await create.getByLabel("SKU").fill("RNG-TEST-PT-8");
  await create.getByRole("button", { name: "Save" }).click();
  await expect(create.getByText("Choose one")).toBeVisible();
  await expect(create.getByText("Enter a whole number, 0 or more")).toBeVisible();
  await create.getByRole("combobox", { name: "Ring size" }).click();
  await page.getByRole("option", { name: "US 8" }).click();
  await create.getByRole("combobox", { name: "Availability" }).click();
  await page.getByRole("option", { name: "Made to order" }).click();
  await create.getByLabel("Own price in CN (CNY)").fill("5000");
  await create.getByRole("button", { name: "Save" }).click();
  await expect(create).toBeHidden();
  await expect(variants.getByRole("row", { name: /RNG-TEST-PT-8/ })).toBeVisible();
  expect(added).toEqual([
    {
      productId: "product-1",
      variant: {
        sku: "RNG-TEST-PT-8",
        optionValues: { ringSize: "8" },
        basePrice: null,
        prices: [{ marketId: "CN", price: { amount: 500000, currency: "CNY" } }],
        fulfilment: "madeToOrder",
        stock: null,
        weightGrams: null,
        media: [],
      },
    },
  ]);

  await variants.getByRole("button", { name: "Edit RNG-TEST-PT-6" }).click();
  const edit = page.getByRole("dialog", { name: "Edit variant" });
  await expect(edit.getByLabel("Base price (AUD)")).toHaveValue("1299");
  await edit.getByLabel("In stock").fill("55");
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(edit).toBeHidden();
  await expect(variants.getByRole("row", { name: /RNG-TEST-PT-6/ })).toContainText("55");
  expect(edited).toMatchObject([
    {
      variantId: "variant-6",
      updatedAt: "2026-12-01T00:00:00.000Z",
      variant: { stock: 55, prices: [], optionValues: { ringSize: "6" } },
    },
  ]);
});

test("filters products by several categories", async ({ page }) => {
  await page.goto("/admin-portal/products");
  await signIn(page, admin);
  await page.getByRole("button", { name: "Show/Hide filters" }).click();
  await page.getByRole("columnheader", { name: "Category" }).getByRole("combobox").click();
  await page.getByRole("option", { name: "Rings" }).click();
  await page.getByRole("option", { name: "Bracelets" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("cell", { name: "Rings", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Bracelets", exact: true })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Necklaces", exact: true })).toHaveCount(0);
});

test("lists users with their picture and type", async ({ page }) => {
  // Any image will do as Jam's picture.
  await page.route("**/users/user-1/profile/picture.jpg", async (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>',
    })
  );
  await page.goto("/admin-portal/users");
  await signIn(page, admin);

  const jam = page.getByRole("row", { name: /jam@example.com/ });
  await expect(jam.getByRole("img", { name: "Jam Lee" })).toBeVisible();
  await expect(jam.getByText("Admin", { exact: true })).toBeVisible();
  const sam = page.getByRole("row", { name: /sam@example.com/ });
  await expect(sam.getByText("S", { exact: true })).toBeVisible();
  await expect(sam.getByText("Customer", { exact: true })).toBeVisible();
  await expect(jam.getByText(/27 Dec 2026/)).toBeVisible(); // last active

  await page.getByRole("searchbox", { name: "Search users" }).fill("customer");
  await expect(page.getByText("1-1 of 1")).toBeVisible();
});

test("refresh loads the latest rows and keeps the search", async ({ page }) => {
  await page.goto("/admin-portal/users");
  await signIn(page, admin);
  await page.getByRole("searchbox", { name: "Search users" }).fill("example.com");
  await expect(page.getByText("1-2 of 2")).toBeVisible();

  // Meanwhile, both users are deleted.
  await page.route("**/v1/trpc/admin.users.list*", (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: [{ result: { data: [] } }],
    })
  );
  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page.getByText("jam@example.com")).toHaveCount(0);
  await expect(page.getByRole("searchbox", { name: "Search users" })).toHaveValue("example.com");
});

test("log out ends the session", async ({ page }) => {
  await page.goto("/admin-portal/users");
  await signIn(page, admin);
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/en-au");
  await page.goto("/admin-portal");
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
});

test("the sidebar opens from the menu button on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/admin-portal");
  await signIn(page, admin);
  await page.getByRole("button", { name: "Open menu" }).click();
  await page
    .getByRole("navigation", { name: "Admin" })
    .getByRole("link", { name: "Users" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Admin" })).toBeHidden();
});
