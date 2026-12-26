import { afterEach, expect, it, vi } from "vitest";
import handler, { readAnswer } from "./reader-ai.js";

afterEach(() => vi.unstubAllEnvs());

it("keeps Ask AI unavailable until explicitly enabled on the server", async () => {
  vi.stubEnv("ASK_AI_ENABLED", "false");
  const res = { setHeader: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn(), end: vi.fn() };
  await handler({ method: "GET" }, res);
  expect(res.json).toHaveBeenCalledWith({ enabled: false });
  await handler({ method: "POST" }, res);
  expect(res.status).toHaveBeenLastCalledWith(503);
});

it("requires an exact source and leaves link resolution to the release page", () => {
  const result = { found: true, answer: "Summary", sources: [] };
  expect(readAnswer(result)).toBeNull();
  const source = { type: "document", label: "Policy, Page 3" };
  expect(readAnswer({ ...result, sources: [source] })).toBeNull();
  const valid = readAnswer({ ...result, sources: [{ ...source, page: 3, link: "https://example.org" }] });
  expect(valid.sources[0].page).toBe(3);
  expect(valid.sources[0]).not.toHaveProperty("link");
  expect(readAnswer({ ...result, found: false })).toEqual({ found: false, answer: "", sources: [] });
});
