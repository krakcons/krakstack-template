import { it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { HtmlLocator, HtmlPlay, TestMediaQueries } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { DocsDocument } from "@krak-stack/registry/docs/client";
import { DocsPage } from "./public";

it.effect("opens the docs drawer with links in the active locale", () =>
  Effect.gen(function* () {
    yield* TestMediaQueries.set("(min-width: 48rem)", false);
    const play = yield* HtmlPlay.make(DocsPage, {
      locale: "fr",
    });
    const toggle = HtmlLocator.role("button", { name: "Afficher ou masquer la barre latérale" });
    yield* play.click(toggle);
    yield* play.expect(HtmlLocator.role("link", { name: "Guide MCP" })).toHaveAttribute("href", "/fr/docs/mcp");
  }).pipe(Effect.provide(Layer.mergeAll(
    TestHost.layer(),
    TestMediaQueries.layer,
    DocsDocument.toLayer(() => Effect.succeed({
      links: [{ slug: "mcp", path: "/fr/docs/mcp", title: "Guide MCP", description: "Intégration", section: "integration", order: 2 }],
    })),
  ))),
);
