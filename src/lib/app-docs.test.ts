import { describe, expect, it } from "@effect/vitest";
import { Schema } from "effect";
import { vi } from "vitest";

import { DocsPageData } from "./app-docs";
import { resolveDocsRoute } from "./app-docs.server";

describe.skipIf(!process.versions.bun)("application docs routing", () => {
  const site = "https://docs.example.test";

  it("serves the local MCP and generated REST API guides in each locale", async () => {
    vi.stubEnv("VITE_SITE_URL", site);
    try {
      for (const locale of ["en", "fr"] as const) {
        const mcp = await resolveDocsRoute("/docs/mcp", locale);
        expect(mcp.status).toBe(200);
        if (mcp.status !== 200) throw new Error("MCP guide did not resolve");
        expect(mcp.data.page).toMatchObject({ locale, path: "/docs/mcp", icon: "lucide:bot" });
        expect(mcp.head.links).toContainEqual({ rel: "canonical", href: `${site}/${locale}/docs/mcp` });

        const api = await resolveDocsRoute("/docs/api-access", locale);
        expect(api.status).toBe(200);
        if (api.status !== 200) throw new Error("REST API guide did not resolve");
        expect(api.data.page).toMatchObject({
          locale,
          path: "/docs/api-access",
          section: "integration",
          icon: "lucide:braces",
          sourceFile: `integrations/${locale}/api-access.mdx`,
        });
        const codec = Schema.fromJsonString(DocsPageData);
        expect(Schema.decodeSync(codec)(Schema.encodeSync(codec)(api.data))).toEqual(api.data);
      }
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("redirects the overview alias, returns 404 for unknown paths, and searches the active locale", async () => {
    vi.stubEnv("VITE_SITE_URL", site);
    try {
      expect(await resolveDocsRoute("/docs/overview", "en")).toEqual({ status: 301, location: "/docs" });
      expect((await resolveDocsRoute("/docs/missing", "fr")).status).toBe(404);
      const result = await resolveDocsRoute("/docs", "fr", "?q=autorisations");
      expect(result.status).toBe(200);
      if (result.status !== 200) throw new Error("Overview did not resolve");
      expect(result.data.results).toContainEqual({
        path: "/docs/permissions",
        title: "Autorisations",
        icon: "lucide:shield-check",
      });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
