import { Effect, Layer } from "effect";
import { HttpRouter, HttpServer, HttpServerRequest, HttpServerResponse } from "effect/http";
import { Docs } from "@krak-stack/registry/docs";
import { HtmlServer } from "effect/ui/html";
import { document } from "virtual:effect/ui/document";
import { paraglideMiddleware } from "./paraglide/server.js";
import { localizeHref } from "./paraglide/runtime.js";
import { App, type AppProps } from "./app/app";
import { pageLocation } from "./app/routes";
import { docsLayer } from "./lib/app-docs.server";

const page = (req: Request, docs: ReturnType<typeof Docs.of>) => paraglideMiddleware(req, async ({ locale }) => {
  const { route, search } = pageLocation(req.url);
  const render = async (props: typeof AppProps.Type, status = 200) => new Response(document(
    await Effect.runPromise(HtmlServer.renderToHtml(App, props, {
      includeProps: true,
    }).pipe(
      Effect.provide(Docs.documentQueryLayer),
      Effect.provideService(Docs, docs),
    )),
  ), {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
  if (route._tag === "LegacyAuth") {
    return new Response(null, {
      status: 302,
      headers: { Location: localizeHref(`/sign-in${search}`, { locale }) },
    });
  }
  if (route._tag === "Docs") {
    const slug = route.params["*"] || undefined;
    const { page, redirectTo } = await Effect.runPromise(docs.document(locale, slug));
    if (redirectTo) {
      return new Response(null, {
        status: 301,
        headers: { Location: `${redirectTo}${search}` },
      });
    }
    return render({ route, locale }, page ? 200 : 404);
  }
  return render({ route }, route._tag === "NotFound" ? 404 : 200);
});

// Only API requests initialize the database and API handler. Tie that
// handler's shutdown to the Vite-generated application's scope.
const api = HttpRouter.use((router) =>
  Effect.gen(function* () {
    let app: Promise<typeof import("./lib/api-handler")> | undefined;
    yield* Effect.addFinalizer(() => Effect.promise(async () => {
      await (await app)?.dispose();
    }));
    yield* router.add("*", "/api/*", (request) =>
      Effect.flatMap(HttpServerRequest.toWeb(request), (web) =>
        Effect.promise(async () => {
          app ??= import("./lib/api-handler");
          return (await app).handler(web);
        }).pipe(Effect.map(HttpServerResponse.fromWeb)),
      ),
    );
  }),
);

const pages = HttpRouter.use((router) => Effect.gen(function* () {
  const docs = yield* Docs;
  yield* router.add("GET", "/*", (request) =>
    Effect.gen(function* () {
      const web = yield* HttpServerRequest.toWeb(request);
      const response = yield* Effect.promise(() => page(web, docs));
      return HttpServerResponse.fromWeb(response);
    }),
  );
}));

export default Layer.merge(
  api,
  Layer.merge(pages, Docs.apiLayer()).pipe(
    Layer.provide(docsLayer),
    Layer.provide(HttpServer.layerServices),
  ),
);
