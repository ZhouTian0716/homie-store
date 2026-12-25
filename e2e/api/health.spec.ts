import { expect, test } from "@playwright/test";

test("health check answers", async ({ request }) => {
  const response = await request.get("/v1/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
});

test("only the web app may call the API from a browser", async ({ request }) => {
  const cors = async (origin: string) =>
    (await request.get("/v1/health", { headers: { Origin: origin } })).headers()[
      "access-control-allow-origin"
    ];
  expect(await cors("http://localhost:5173")).toBe("http://localhost:5173");
  expect(await cors("https://evil.example")).toBeUndefined();
});

test("the admin API refuses visitors", async ({ request }) => {
  const response = await request.get("/v1/trpc/admin.stockItems.list");
  expect(response.status()).toBe(401);
});
