import { expect, it } from "@effect/vitest";
import { Docs } from "@krak-stack/registry/docs";
import { Effect, Layer } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import { HttpApi, HttpApiBuilder } from "effect/http-api";
import { DocsApiGroup } from "@krak-stack/registry/docs/api";
import { docsServiceLayer, docsRuntime } from "./app-docs.server";

const Api = HttpApi.make("TestApi").add(DocsApiGroup).prefix("/api");

it.skipIf(!process.versions.bun)(
  "loads the docs and preserves overview aliases in both locales",
  async () => {
    const docsApi = HttpRouter.toWebHandler(
      HttpApiBuilder.layer(Api).pipe(
        Layer.provide(HttpApiBuilder.group(Api, "docs", Docs.apiHandlers)),
        Layer.provide(docsServiceLayer),
        Layer.provide(HttpServer.layerServices),
      ),
    );
    try {
      const docs = await docsRuntime.runPromise(Docs);
      for (const locale of ["en", "fr"] as const) {
        const index = await Effect.runPromise(docs.document(locale));
        expect(index.page?.path).toBe("/docs");
        expect(index.redirectTo).toBeUndefined();
        const alias = await Effect.runPromise(
          docs.document(locale, "overview"),
        );
        expect(alias.redirectTo).toBe("/docs");
        expect(
          (await Effect.runPromise(docs.document(locale, "api-access"))).page
            ?.section,
        ).toBe("integration");
        expect(
          (await Effect.runPromise(docs.document(locale, "permissions"))).page
            ?.locale,
        ).toBe(locale);
      }
      const response = await docsApi.handler(
        new Request("http://localhost/api/docs/search?locale=en&q=REST"),
      );
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ slug: "api-access" }),
        ]),
      );
    } finally {
      await docsApi.dispose();
      await docsRuntime.dispose();
    }
  },
);
