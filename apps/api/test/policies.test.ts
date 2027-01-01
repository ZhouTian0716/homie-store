import type { AdminPolicy, Policy, PolicySaveInput } from "@homie/shared/schemas/policy";
import type { RichText } from "@homie/shared/schemas/rich-text";
import { expect, test } from "@playwright/test";
import { buildSeed } from "../seed/build.js";
import { app } from "../src/app.js";
import { fakeTable, restoreTable } from "./fake-table.js";
import { invoke } from "./invoke.js";
import { createToken, trustTestTokens } from "./tokens.js";

const seed = buildSeed();
const realFetch = globalThis.fetch;

test.beforeEach(() => {
  trustTestTokens();
  fakeTable(seed);
  globalThis.fetch = async () => Response.json({}); // the "still signed in" check
  process.env.PRODUCT_MEDIA_BUCKET = "test-products";
  process.env.AWS_ACCESS_KEY_ID = "test";
  process.env.AWS_SECRET_ACCESS_KEY = "test";
});
test.afterEach(() => {
  restoreTable();
  globalThis.fetch = realFetch;
});

const authorization = (groups: string[]) => `Bearer ${createToken({ "cognito:groups": groups })}`;
const unwrap = <T>(json: unknown) => {
  const { result, error } = json as { result?: { data: T }; error?: { message: string } };
  return { data: result?.data, message: error?.message };
};

async function query<T>(procedure: string, input: unknown, headers: Record<string, string> = {}) {
  const res = await invoke(app, "GET", `/v1/trpc/${procedure}`, {
    query: `input=${encodeURIComponent(JSON.stringify(input))}`,
    headers,
  });
  return { ...res, ...unwrap<T>(res.json) };
}
async function mutate<T>(procedure: string, input: unknown, groups = ["admin"]) {
  const body = JSON.stringify(input);
  const res = await invoke(app, "POST", `/v1/trpc/admin.policies.${procedure}`, {
    body,
    headers: {
      authorization: authorization(groups),
      "content-type": "application/json",
      "content-length": String(Buffer.byteLength(body)),
    },
  });
  return { ...res, ...unwrap<T>(res.json) };
}

const id = { type: "privacy", locale: "en-AU" } as const;
const readDraft = async (groups = ["admin"]) =>
  query<AdminPolicy>("admin.policies.get", id, { authorization: authorization(groups) });
const readPublic = async (language = "en-AU", market = "AU") =>
  (
    await query<Policy>(
      "policies.get",
      { type: "privacy" },
      { "accept-language": language, "x-market": market }
    )
  ).data;

const content: RichText = {
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: "New text" }] }],
};
async function change(changes: Partial<PolicySaveInput> = {}): Promise<PolicySaveInput> {
  const { data } = await readDraft();
  const updatedAt = data?.updatedAt ?? null;
  return { ...id, title: "New title", content, updatedAt, publish: false, ...changes };
}

test.describe("policies", () => {
  test("shoppers get the text of their language", async () => {
    expect((await readPublic())?.title).toBe("Privacy Policy");
    expect((await readPublic("zh-CN", "CN"))?.title).toBe("隐私政策");
  });

  test("is null before anything is published", async () => {
    fakeTable(seed.filter(({ entityType }) => entityType !== "PolicyVersion"));
    expect(await readPublic()).toBeNull();
  });

  test("a draft stays hidden until it is published, which then replaces the old version", async () => {
    const saved = await mutate<AdminPolicy>("save", await change());
    expect(saved.data).toMatchObject({ title: "New title", content });
    expect((await readDraft()).data).toEqual(saved.data);
    expect((await readPublic())?.title).toBe("Privacy Policy");

    const published = await mutate<AdminPolicy>("save", await change({ publish: true }));
    expect(published.data?.publishedAt).toBe(published.data?.updatedAt);
    expect(await readPublic()).toMatchObject({ title: "New title", content });
  });

  test("the first save creates it, and only once", async () => {
    fakeTable(seed.filter(({ entityType }) => !entityType.startsWith("Policy")));
    expect((await readDraft()).data).toMatchObject({ title: "", updatedAt: null });
    const first = await change();
    expect((await mutate("save", first)).statusCode).toBe(200);
    expect((await mutate("save", first)).statusCode).toBe(409);
  });

  test("refuses to save over someone else's changes", async () => {
    const stale = await change({ updatedAt: "2020-01-01T00:00:00.000Z" });
    const { statusCode, message } = await mutate("save", stale);
    expect(statusCode).toBe(409);
    expect(message).toContain("Someone else changed this policy");
  });

  test("refuses unsafe links, outside images, unknown parts and text that is too long", async () => {
    const withNode = (node: object) => ({ type: "doc", content: [node] }) as unknown as RichText;
    const link = { type: "link", attrs: { href: "javascript:alert(1)" } };
    for (const unsafe of [
      withNode({ type: "paragraph", content: [{ type: "text", text: "x", marks: [link] }] }),
      withNode({ type: "image", attrs: { path: "https://example.com/a.jpg" } }),
      withNode({ type: "script" }),
      withNode({ type: "text", text: "x".repeat(130_000) }),
    ]) {
      expect((await mutate("save", await change({ content: unsafe }))).statusCode).toBe(400);
    }
  });

  test("only admins can read drafts, save and upload", async () => {
    const input = await change();
    expect((await readDraft([])).statusCode).toBe(403);
    expect((await mutate("save", input, [])).statusCode).toBe(403);
    const upload = { contentType: "image/jpeg", bytes: 1 };
    expect((await mutate("createImageUpload", upload, [])).statusCode).toBe(403);
  });

  test("gives upload links for JPEG and SVG images up to their limits", async () => {
    const upload = (contentType: string, bytes: number) =>
      mutate<{ path: string }>("createImageUpload", { contentType, bytes });
    const folder = "stores/jewellery/policies/";
    expect((await upload("image/svg+xml", 500_000)).data?.path).toMatch(
      new RegExp(`^${folder}[0-9a-f-]{36}\\.svg$`)
    );
    expect((await upload("image/jpeg", 5_000_000)).statusCode).toBe(200);
    expect((await upload("image/svg+xml", 500_001)).statusCode).toBe(400);
    expect((await upload("image/png", 1)).statusCode).toBe(400);
  });
});
