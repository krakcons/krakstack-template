import { describe, expect, it } from "@effect/vitest";
import { vi } from "vitest";

import { getAuthSession } from "./index";

describe("route session queries", () => {
  it("returns null for a signed-out session", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Response("null", {
          headers: { "content-type": "application/json" },
        }),
    );
    try {
      expect(await getAuthSession()).toBeNull();
      expect(fetch).toHaveBeenCalledTimes(1);
    } finally {
      fetch.mockRestore();
    }
  });

  it("propagates session failures rather than treating them as signed-out", async () => {
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("session unavailable"));
    try {
      await expect(getAuthSession()).rejects.toThrow();
    } finally {
      fetch.mockRestore();
    }
  });
});
