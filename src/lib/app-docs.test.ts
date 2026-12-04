import { describe, expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { HtmlServer } from "effect/ui/html";
import { vi } from "vitest";

import { DocsPageData } from "./app-docs";
import { DocsPage } from "@/app/public";

describe.skipIf(!process.versions.bun)("application docs routing", () => {
  const site = "https://docs.example.test";

  it("serves the local MCP and generated REST API guides in each locale", async () => {
    const { resolveDocsRoute } = await import("./app-docs.server");
    vi.stubEnv("VITE_SITE_URL", site);
    try {
      for (const locale of ["en", "fr"] as const) {
        const mcp = resolveDocsRoute("/docs/mcp", locale);
        expect(mcp.status).toBe(200);
        if (mcp.status !== 200) throw new Error("MCP guide did not resolve");
        expect(mcp.data.page).toMatchObject({ locale, path: "/docs/mcp", icon: "lucide:bot" });
        const rendered = await Effect.runPromise(HtmlServer.renderToHtml(DocsPage, mcp.data));
        expect(rendered.head).toContain(`<link rel="canonical" href="${site}/${locale}/docs/mcp"`);
        for (const language of ["en", "fr", "x-default"]) {
          expect(rendered.head).toContain(`hreflang="${language}"`);
        }
        expect(rendered.htmlAttributes).toContain(`lang="${locale}"`);

        const api = resolveDocsRoute("/docs/api-access", locale);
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
    const { resolveDocsRoute } = await import("./app-docs.server");
    vi.stubEnv("VITE_SITE_URL", site);
    try {
      expect(resolveDocsRoute("/docs/overview", "en")).toEqual({ status: 301, location: "/docs" });
      expect(resolveDocsRoute("/docs/missing", "fr").status).toBe(404);
      const result = resolveDocsRoute("/docs", "fr", "?q=autorisations");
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
