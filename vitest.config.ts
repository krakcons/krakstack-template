import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import { markdown } from "effect/ui/html/MarkdownVite";
import { DocsFrontmatter } from "./src/lib/app-docs.ts";

const env = loadEnv(process.env.NODE_ENV ?? "test", process.cwd(), "");

export default defineConfig({
  plugins: [markdown({ frontmatter: DocsFrontmatter })],
  resolve: {
    alias: {
      "@": new URL("./src", import.meta.url).pathname,
    },
  },
  test: {
    server: {
      deps: {
        inline: ["@krak-stack/auth", "@krak-stack/registry"],
      },
    },
    env: {
      TEST_DATABASE_URL: process.env.TEST_DATABASE_URL ?? env.TEST_DATABASE_URL,
    },
    include: [
      "src/**/*.test.ts",
      "src/**/*.test.tsx",
      "tests/**/*.test.ts",
      "tests/**/*.test.tsx",
    ],
  },
});
