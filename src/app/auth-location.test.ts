import { describe, expect, it } from "@effect/vitest";
import { safeAuthReturnPath } from "./auth-location";

describe("auth return paths", () => {
  it("preserves a local admin destination including its search and hash", () => {
    const path = "/fr/admin?page=2#tasks";
    expect(safeAuthReturnPath(path)).toBe(path);
  });

  it.each([
    "https://example.test",
    "//example.test",
    "/\\example.test",
    "/\t/example.test",
    "/.%2e//example.test",
  ])("rejects a path that could redirect outside the app: %s", (path) => {
    expect(safeAuthReturnPath(path)).toBeUndefined();
  });
});
