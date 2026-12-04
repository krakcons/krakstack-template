import { it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { HtmlLocator, HtmlPlay, TestMediaQueries } from "effect/ui/html/testing";
import { TestHost } from "effect/ui/testing";
import { DocsPage } from "./public";

it.effect("uses localized docs links in the mobile drawer and searches body text", () =>
  Effect.gen(function* () {
    yield* TestMediaQueries.set("(min-width: 48rem)", false);
    const play = yield* HtmlPlay.make(DocsPage, {
      origin: "https://docs.example.test",
      pathname: "/docs",
      search: "",
      locale: "fr",
      results: [],
      query: "",
      sections: [{
        id: "start",
        pages: [
          { path: "/docs", title: "Aperçu", description: "Bienvenue", searchText: "apercu bienvenue" },
          { path: "/docs/mcp", title: "Guide MCP", description: "Intégration", searchText: "guide mcp integration jeton personnalise" },
        ],
      }],
    });
    const toggle = HtmlLocator.role("button", { name: "Afficher ou masquer la barre latérale" });
    yield* play.click(toggle);
    yield* play.expect(HtmlLocator.role("link", { name: "Guide MCP" })).toHaveAttribute("href", "/fr/docs/mcp");
    yield* play.click(toggle);

    const search = HtmlLocator.role("button", { name: "Rechercher dans la documentation" });
    yield* play.click(search);
    const input = HtmlLocator.role("combobox", { name: "Rechercher dans la documentation" });
    yield* play.type(input, "personnalisé jeton");
    yield* play.expect(HtmlLocator.role("option", { name: /Guide MCP/ })).toExist();
    yield* play.expect(HtmlLocator.role("option", { name: /Aperçu/ })).toBeAbsent();
    yield* play.click(HtmlLocator.role("option", { name: /Guide MCP/ }));
    yield* play.expect(search).toHaveAttribute("aria-expanded", "false");
  }).pipe(Effect.provide(Layer.merge(TestHost.layer(), TestMediaQueries.layer))),
);
