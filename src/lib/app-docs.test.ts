import { describe, expect, it } from "@effect/vitest";
import { vi } from "vitest";

import { loadAppDocsPages } from "./app-docs.server";

describe("application docs configuration", () => {
  // The registry's production docs loader requires Bun. Run with bun --bun run test.
  it.skipIf(!process.versions.bun)(
    "accepts the real docs metadata and resolves integration guides in both locales",
    async () => {
      vi.stubEnv("VITE_SITE_URL", "https://docs.example.test");

      try {
        const { makeAppDocs } = await import("./app-docs");
        const pages = await loadAppDocsPages();
        const docs = makeAppDocs(pages);

        for (const locale of ["en", "fr"]) {
          const resolution = docs.resolve("mcp", locale);
          expect(resolution?.canonical).toBe(true);
          expect(resolution?.page.locale).toBe(locale);
          expect(resolution?.page.path).toBe("/docs/mcp");
          expect(resolution?.page.icon).toBe("lucide:bot");

          const api = docs.resolve("api-access", locale);
          expect(api?.canonical).toBe(true);
          expect(api?.page.locale).toBe(locale);
          expect(api?.page.path).toBe("/docs/api-access");
          expect(api?.page.section).toBe("integration");
          expect(api?.page.icon).toBe("lucide:braces");
          expect(api?.page.sourceFile).toBe(
            `integrations/${locale}/api-access.mdx`,
          );
        }
      } finally {
        vi.unstubAllEnvs();
      }
    },
  );
});
