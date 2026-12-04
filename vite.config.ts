import { defineConfig } from "vite";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { plugin as effectUi } from "effect/ui/html/HtmlServerVite";
import { markdown } from "effect/ui/html/MarkdownVite";
import { DocsFrontmatter } from "./src/lib/app-docs.ts";

const config = defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@krak-stack/registry/effectcn/form": fileURLToPath(
        new URL("./src/components/effectcn/form-compat.ts", import.meta.url),
      ),
    },
    dedupe: ["effect", "@inlang/paraglide-js"],
    tsconfigPaths: true,
  },
  build: { outDir: "dist/client" },
  optimizeDeps: {
    exclude: ["@krak-stack/registry"],
    include: ["effect", "effect/ui", "effect/ui/html", "effect/ui/kit"],
  },
  ssr: { noExternal: ["@krak-stack/registry"] },
  server: {
    port: Number(process.env.PORT) || 3000,
  },
  plugins: [
    markdown({ frontmatter: DocsFrontmatter }),
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/paraglide",
      strategy: ["url", "cookie", "preferredLanguage", "baseLocale"],
      cookieName: "locale",
      urlPatterns: [
        {
          pattern: "/:path(.*)?",
          localized: [
            ["en", "/en/:path(.*)?"],
            ["fr", "/fr/:path(.*)?"],
          ],
        },
      ],
      routeStrategies: [{ match: "/api/:path(.*)?", exclude: true }],
    }),
    tailwindcss(),
    effectUi({ entry: "/src/server.ts", serverOutDir: "dist/server" }),
  ],
});

export default config;
