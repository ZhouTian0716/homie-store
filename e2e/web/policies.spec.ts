/// <reference lib="dom" />
import { expect, test, type Page } from "@playwright/test";
import type {
  AdminPolicy,
  Policy,
  PolicySaveInput,
} from "../../packages/shared/src/schemas/policy.js";
import type { RichText } from "../../packages/shared/src/schemas/rich-text.js";
import { fakeCognito, signIn } from "./fake-cognito.js";

const publishedAt = "2027-01-01T00:00:00.000Z";
const imagePath = "stores/jewellery/policies/test-image.svg";
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="teal"/></svg>';
const text = (value: string) => ({ type: "text" as const, text: value });
const cell = (type: "tableHeader" | "tableCell", value: string) => ({
  type,
  content: [{ type: "paragraph" as const, content: [text(value)] }],
});
const content: RichText = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [text("What we collect")] },
    {
      type: "table",
      content: [
        { type: "tableRow", content: [cell("tableHeader", "Information")] },
        { type: "tableRow", content: [cell("tableCell", "Email")] },
      ],
    },
    {
      type: "bulletList",
      content: [
        { type: "listItem", content: [{ type: "paragraph", content: [text("To send orders")] }] },
      ],
    },
    { type: "image", attrs: { path: imagePath, alt: "A diagram", width: 120, height: 60 } },
    {
      type: "paragraph",
      attrs: { textAlign: "center" },
      content: [
        {
          ...text("Ask us"),
          marks: [{ type: "link", attrs: { href: "https://example.com/help" } }],
        },
        { ...text(" in red"), marks: [{ type: "textStyle", attrs: { color: "crimson" } }] },
      ],
    },
  ],
};

const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
const reply = (data: unknown) => ({ headers, json: [{ result: { data } }] });

/** React reports wrong attributes and the like only in the console. */
function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test.describe("policy pop-up", () => {
  const openPolicy = async (page: Page, policy: Policy) => {
    await fakeCognito(page);
    await page.route("**/v1/trpc/policies.get*", (route) => route.fulfill(reply(policy)));
    await page.route(`**/${imagePath}`, (route) =>
      route.fulfill({ contentType: "image/svg+xml", body: svg })
    );
    await page.goto("/en-au");
    await page.getByRole("contentinfo").getByRole("button", { name: "Privacy" }).click();
    return page.getByRole("dialog");
  };

  test("shows headings, tables, lists, images and links from the footer", async ({ page }) => {
    const errors = collectErrors(page);
    const dialog = await openPolicy(page, { title: "Our Privacy Policy", content, publishedAt });
    await expect(dialog).toHaveAccessibleName("Our Privacy Policy");
    await expect(dialog.getByText("Last updated 1 January 2027")).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "What we collect" })).toBeVisible();
    await expect(dialog.getByRole("columnheader", { name: "Information" })).toBeVisible();
    await expect(dialog.getByRole("listitem")).toHaveText("To send orders");
    const image = dialog.getByRole("img", { name: "A diagram" });
    await expect(image).toHaveJSProperty("naturalWidth", 200);
    await expect(image).toHaveJSProperty("width", 120);
    await expect(dialog.getByRole("link", { name: "Ask us" })).toHaveAttribute(
      "href",
      "https://example.com/help"
    );
    await expect(dialog.getByText("in red")).toHaveCSS("color", "rgb(220, 20, 60)");

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("says so when nothing is published yet", async ({ page }) => {
    const dialog = await openPolicy(page, null);
    await expect(dialog.getByText("This policy is not available yet.")).toBeVisible();
  });
});

test.describe("policy editor", () => {
  let saves: PolicySaveInput[];

  test.beforeEach(async ({ page }) => {
    saves = [];
    let policy: AdminPolicy = { title: "Old title", content, updatedAt: publishedAt, publishedAt };
    await fakeCognito(page, { isAdmin: true });
    await page.route("**/v1/trpc/admin.policies.get*", (route) => route.fulfill(reply(policy)));
    await page.route("**/v1/trpc/admin.policies.save*", (route) => {
      if (route.request().method() === "OPTIONS") return route.fulfill({ headers });
      const input = (route.request().postDataJSON() as Record<string, PolicySaveInput>)["0"]!;
      saves.push(input);
      const updatedAt = `2027-01-0${saves.length + 1}T00:00:00.000Z`;
      policy = {
        ...policy,
        title: input.title,
        content: input.content,
        updatedAt,
        ...(input.publish && { publishedAt: updatedAt }),
      };
      return route.fulfill(reply(policy));
    });
    await page.route("**/v1/trpc/admin.policies.createImageUpload*", (route) =>
      route.fulfill(
        reply({ url: `https://product-media.example.com/${imagePath}`, path: imagePath })
      )
    );
    await page.goto("/admin-portal/settings/policies");
    await signIn(page, { isAdmin: true });
    await expect(page.getByLabel("Title")).toHaveValue("Old title");
  });

  const editor = (page: Page) => page.getByRole("textbox", { name: "Policy text" });
  const tool = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
  const choose = async (page: Page, select: string, option: string) => {
    await page.getByRole("combobox", { name: select }).click();
    await page.getByRole("option", { name: option }).click();
  };
  /** The editor takes the focus back a moment after a toolbar button is used. */
  const type = async (page: Page, value: string) => {
    await expect(editor(page)).toBeFocused();
    await page.keyboard.type(value);
  };
  const clear = async (page: Page) => {
    await editor(page).click();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("Delete");
  };

  test("formats text, saves a draft, then publishes", async ({ page }) => {
    const errors = collectErrors(page);
    await expect(tool(page, "Publish")).toBeDisabled();
    await clear(page);
    await choose(page, "Paragraph style", "Heading 1");
    await type(page, "Returns");
    await page.keyboard.press("Enter");
    await choose(page, "Font", "Serif");
    await choose(page, "Text colour", "Blue");
    await type(page, "Within ");
    await tool(page, "Bold").click();
    await type(page, "30 days");
    await expect(page.getByText("Unsaved changes")).toBeVisible();
    await tool(page, "Save draft").click();
    await expect(page.getByText("Draft not published")).toBeVisible();

    const style = { type: "textStyle", attrs: { fontFamily: "serif", color: "royalblue" } };
    expect(saves[0]).toMatchObject({ type: "privacy", locale: "en-AU", publish: false });
    expect(saves[0]?.updatedAt).toBe(publishedAt);
    expect(saves[0]?.content.content.slice(0, 2)).toMatchObject([
      { type: "heading", attrs: { level: 2 }, content: [{ text: "Returns" }] },
      {
        type: "paragraph",
        content: [{ text: "Within ", marks: [style] }, { text: "30 days" }],
      },
    ]);
    expect(saves[0]?.content.content[1]?.content?.[1]?.marks).toHaveLength(2);

    await tool(page, "Publish").click();
    await tool(page, "Publish now").click();
    await expect(page.getByText("Published", { exact: true }).first()).toBeVisible();
    expect(saves[1]).toMatchObject({ publish: true, updatedAt: "2027-01-02T00:00:00.000Z" });
    expect(errors).toEqual([]);
  });

  test("adds tables, links and SVG images", async ({ page }) => {
    await clear(page);
    await tool(page, "Link").click();
    await page.getByLabel("Web address").fill("javascript:alert(1)");
    await tool(page, "Apply").click();
    await expect(page.getByText("Start with https://")).toBeVisible();
    await page.getByLabel("Web address").fill("https://example.com");
    await tool(page, "Apply").click();
    await expect(editor(page).getByRole("link", { name: "https://example.com" })).toBeVisible();

    await page.locator('input[type="file"]').setInputFiles({
      name: "logo.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from(svg),
    });
    await expect(editor(page).locator("img")).toHaveAttribute("src", new RegExp(imagePath));
    await editor(page).locator("img").click();
    await tool(page, "Image description").click();
    await page.getByLabel("What the image shows").fill("Our logo");
    await tool(page, "Apply").click();
    await expect(editor(page).getByRole("img", { name: "Our logo" })).toBeVisible();

    // The image is still selected, and must not be replaced.
    await tool(page, "Insert table").click();
    await type(page, "Header");
    await tool(page, "Add row").click();
    await expect(editor(page).getByRole("row")).toHaveCount(4);
    await tool(page, "Save draft").click();
    await expect.poll(() => saves.length).toBe(1);
    const saved = JSON.stringify(saves[0]?.content);
    expect(saved).toContain(`"path":"${imagePath}"`);
    expect(saved).toContain('"alt":"Our logo"');
    expect(saved).toContain('"type":"tableHeader"');
  });

  test("pasted text keeps its structure but not its own fonts and colours", async ({ page }) => {
    await clear(page);
    await editor(page).evaluate((element) => {
      const data = new DataTransfer();
      data.setData(
        "text/html",
        `<h1>Shipping</h1><p style="text-align:center"><b><span style="font-family:Calibri;font-size:11pt;color:black">Fast</span></b> <span style="color: crimson">delivery</span></p>
         <img src="https://example.com/tracker.png"><table><tr><td>Sydney</td></tr></table>`
      );
      element.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true }));
    });
    await expect(editor(page).getByRole("heading", { level: 2, name: "Shipping" })).toBeVisible();
    await expect(editor(page).getByRole("cell", { name: "Sydney" })).toBeVisible();
    await tool(page, "Save draft").click();
    await expect.poll(() => saves.length).toBe(1);
    const saved = JSON.stringify(saves[0]?.content);
    expect(saved).toContain('"type":"bold"');
    expect(saved).toContain('"color":"crimson"');
    expect(saved).not.toMatch(/Calibri|11pt|black|tracker/);
  });

  test("asks before switching policy with unsaved changes", async ({ page }) => {
    await page.getByLabel("Title").fill("New title");
    page.once("dialog", (dialog) => void dialog.dismiss());
    await choose(page, "Policy", "Terms of sale");
    await expect(page.getByLabel("Title")).toHaveValue("New title");
    page.once("dialog", (dialog) => void dialog.accept());
    await choose(page, "Policy", "Terms of sale");
    await expect(page.getByLabel("Title")).toHaveValue("Old title");
  });
});
