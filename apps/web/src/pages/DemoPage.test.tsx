import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AppProviders } from "../app/AppProviders";
import "../i18n";
import { http } from "../lib/http";
import { DemoPage } from "./DemoPage";

const item = { name: "demo-data", price: 123, description: "Demo" };
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(http, "get").mockResolvedValue({ data: item });
  fetchMock.mockImplementation(async (_url, init) =>
    Response.json([
      { result: { data: init?.method === "POST" ? { quantity: 2, total: 246 } : item } },
    ])
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockReset();
});

const posts = () => fetchMock.mock.calls.filter(([, init]) => init?.method === "POST");

it("loads over tRPC and axios, and only sends input that passes the shared schema", async () => {
  render(
    <AppProviders>
      <DemoPage />
    </AppProviders>
  );
  await waitFor(() => expect(screen.getAllByText("demo-data: 123")).toHaveLength(2));

  const quantity = screen.getByLabelText("Quantity");
  fireEvent.change(quantity, { target: { value: "0" } });
  fireEvent.click(screen.getByRole("button", { name: "Get quote" }));
  await screen.findByText("Enter a whole number from 1 to 100");
  expect(posts()).toHaveLength(0);

  fireEvent.change(quantity, { target: { value: "2" } });
  fireEvent.click(screen.getByRole("button", { name: "Get quote" }));
  await screen.findByText("2 items cost 246");
  expect(posts()).toHaveLength(1);
});
