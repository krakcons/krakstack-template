import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import { HtmlServer } from "effect/ui/html";
import { document } from "virtual:effect/ui/document";
import { paraglideMiddleware } from "./paraglide/server.js";
import { getLocale, localizeHref } from "./paraglide/runtime.js";
import { m } from "./paraglide/messages.js";
import { DocsPage, HomePage } from "./app/public";
import { NotFoundPage } from "./app/not-found";
import { isAdminPage, isAuthPage, pageLocation } from "./app/routes";
import { resolveDocsRoute } from "./lib/app-docs.server";

const escapeHtml = (text: string) => text.replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const renderHead = (head: Extract<Awaited<ReturnType<typeof resolveDocsRoute>>, { data: object }>["head"]) =>
  head.meta.map((tag) => tag.title !== undefined ? `<title>${escapeHtml(tag.title)}</title>`
    : tag.content === undefined ? ""
    : `<meta ${tag.name ? `name="${escapeHtml(tag.name)}"` : `property="${escapeHtml(tag.property ?? "")}"`} content="${escapeHtml(tag.content)}">`)
    .concat(head.links.map((link) => {
      const lang = "hrefLang" in link ? link.hrefLang : undefined;
      return `<link rel="${escapeHtml(link.rel)}" href="${escapeHtml(link.href)}"${lang ? ` hreflang="${escapeHtml(lang)}"` : ""}>`;
    })).join("");

const page = (req: Request) => paraglideMiddleware(req, async ({ locale }) => {
  const { pathname, search } = pageLocation(req.url);
  const props = { pathname, search };
  const title = `<title>${escapeHtml(`${m.home_brand()} ${m.app_name()}`)}</title>`;
  const render = (rendered?: HtmlServer.Rendered<unknown>, status = 200, head = title) => new Response(document({
    html: rendered?.html ?? "",
    state: rendered?.state ?? {},
    model: null,
    failures: [],
    htmlAttributes: `lang="${getLocale()}"`,
    bodyAttributes: "",
    head: head + (rendered?.head ?? ""),
  }), {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
  if (pathname === "/auth") {
    return new Response(null, {
      status: 302,
      headers: { Location: localizeHref(`/sign-in${search}`, { locale }) },
    });
  }
  if (isAuthPage(pathname) || isAdminPage(pathname)) return render();
  if (pathname === "/") {
    return render(await Effect.runPromise(HtmlServer.renderToHtml(HomePage, props)));
  }
  if (pathname === "/docs" || pathname.startsWith("/docs/")) {
    const result = await resolveDocsRoute(pathname, locale, search);
    if (result.status === 301) {
      return new Response(null, {
        status: 301,
        headers: { Location: localizeHref(`${result.location}${search}`, { locale }) },
      });
    }
    return render(
      await Effect.runPromise(HtmlServer.renderToHtml(DocsPage, result.data, { includeProps: true })),
      result.status,
      renderHead(result.head),
    );
  }
  return render(await Effect.runPromise(HtmlServer.renderToHtml(NotFoundPage, {})), 404);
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
