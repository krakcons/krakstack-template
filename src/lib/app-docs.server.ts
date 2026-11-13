import { loadMdxDocsDirectory } from "@krak-stack/registry/docs/server";
import { createIntegrationDocs } from "@krak-stack/registry/docs/integrations";
import { Schema } from "effect";

const DocsOrigin = Schema.TemplateLiteral([
  Schema.Literals(["http", "https"]),
  "://",
  Schema.String,
]).annotate({ identifier: "IntegrationDocsOrigin" });

export const loadAppDocsPages = async () => {
  const siteUrl = Schema.decodeUnknownSync(DocsOrigin)(
    import.meta.env.VITE_SITE_URL,
  );
  const pages = await loadMdxDocsDirectory("src/content/docs");
  return createIntegrationDocs({
    appName: "KrakStack",
    origin: Schema.decodeUnknownSync(DocsOrigin)(new URL(siteUrl).origin),
    order: 11,
    api: true,
    // Keep the local MCP guide: this server uses API keys, not OAuth.
    pages,
  });
};
