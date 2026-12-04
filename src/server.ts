import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { HtmlServer } from "effect/ui/html";
import { document } from "virtual:effect/ui/document";
import { paraglideMiddleware } from "./paraglide/server.js";
import { localizeHref } from "./paraglide/runtime.js";
import { App, type AppProps } from "./app/app";
import { pageLocation } from "./app/routes";
import { resolveDocsRoute } from "./lib/app-docs.server";

const page = (req: Request) => paraglideMiddleware(req, async ({ locale }) => {
  const { route, pathname, search } = pageLocation(req.url);
  const render = async (props: typeof AppProps.Type, status = 200) => new Response(document(
    await Effect.runPromise(HtmlServer.renderToHtml(App, props, { includeProps: true })),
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
    const result = resolveDocsRoute(pathname, locale, search);
    if (result.status === 301) {
      return new Response(null, {
        status: 301,
        headers: { Location: localizeHref(`${result.location}${search}`, { locale }) },
      });
    }
    return render({ route, docs: result.data }, result.status);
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

export default Layer.merge(
  api,
  HttpRouter.add("GET", "/*", (request) =>
    Effect.flatMap(HttpServerRequest.toWeb(request), (web) =>
      Effect.promise(() => page(web)).pipe(Effect.map(HttpServerResponse.fromWeb)),
    ),
  ),
);

// Pages render per request so locale negotiation and docs search stay live.
export const prerender: ReadonlyArray<string> = [];
