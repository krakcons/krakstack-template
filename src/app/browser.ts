import { Effect, Fiber, Layer, Schema } from "effect";
import { BrowserHost, HtmlHydrate } from "effect/ui/html";
import { AdminPage } from "./admin";
import { AuthPage } from "./auth";
import { HomePage, DocsPage } from "./public";
import { DocsPageData } from "@/lib/app-docs";
import { NotFoundPage } from "./not-found";
import { isAdminPage, isAuthPage, pageLocation } from "./routes";
import { browserTelemetry } from "./telemetry";
import "../styles.css";

const stateSchema = Schema.fromJsonString(
  Schema.StructWithRest(
    Schema.Struct({
      "~deferred": Schema.optional(Schema.Array(Schema.String)),
      "~static": Schema.optional(Schema.Boolean),
      "~key": Schema.optional(Schema.String),
    }),
    [Schema.Record(Schema.String, Schema.Unknown)],
  ),
).annotate({ identifier: "AppHydrationState" });

const mount = (container: HTMLElement): Layer.Layer<never> => {
  const props = pageLocation(location.href);
  if (isAdminPage(props.pathname)) return BrowserHost.mount(AdminPage, props, container);
  if (isAuthPage(props.pathname)) return BrowserHost.mount(AuthPage, props, container);
  const state = Schema.decodeSync(stateSchema)(document.getElementById("state")?.textContent ?? "{}");
  if (props.pathname === "/") return HtmlHydrate.hydrate(HomePage, props, container, state);
  if (props.pathname === "/docs" || props.pathname.startsWith("/docs/")) {
    const data = Schema.decodeUnknownSync(DocsPageData)(state["~props"]);
    return HtmlHydrate.hydrate(DocsPage, data, container, state);
  }
  return HtmlHydrate.hydrate(NotFoundPage, {}, container, state);
};

const container = document.getElementById("app");
if (container) {
  const fiber = Layer.launch(Layer.mergeAll(browserTelemetry, mount(container))).pipe(Effect.runFork);
  import.meta.hot?.dispose(() => { Effect.runFork(Fiber.interrupt(fiber)); });
}
