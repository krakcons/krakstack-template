import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { Docs } from "@krak-stack/registry/docs";
import { docsLayer } from "./app-docs.server";

describe.skipIf(!process.versions.bun)("docs routing", () => {
  it.effect("localizes documents, navigation, and search through the same service", () =>
    Effect.gen(function* () {
      const docs = yield* Docs;
      const { page, links, redirectTo } = yield* docs.document("fr", "overview");
      expect(page?.path).toBe("/fr/docs");
      expect(redirectTo).toBe("/fr/docs");
      expect(links.map(({ path }) => path)).toContain("/fr/docs/permissions");
      expect(yield* docs.search("fr", "autorisations")).toContainEqual(
        expect.objectContaining({ path: "/fr/docs/permissions" }),
      );
    }).pipe(Effect.provide(docsLayer)),
  );

  it.effect("does not redirect the docs index or an unmatched slug", () =>
    Effect.gen(function* () {
      const docs = yield* Docs;
      const index = yield* docs.document("fr");
      expect(index.page?.path).toBe("/fr/docs");
      expect(index.redirectTo).toBeUndefined();

      const missing = yield* docs.document("fr", "Invalid Slug");
      expect(missing.page).toBeUndefined();
      expect(missing.redirectTo).toBeUndefined();
    }).pipe(Effect.provide(docsLayer)),
  );
});
