import { Effect, Fiber, Layer, Schema } from "effect";
import { HtmlHydrate } from "effect/ui/html";
import { docsBrowserDocumentLayer } from "@krak-stack/registry/docs/client";
import { App } from "./app";
import { browserTelemetry } from "./telemetry";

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

const container = document.getElementById("app");
if (container) {
  const state = Schema.decodeSync(stateSchema)(document.getElementById("state")?.textContent ?? "{}");
  const page = HtmlHydrate.hydrate(App, HtmlHydrate.decodeProps(App, state), container, state);
  const app = Layer.mergeAll(browserTelemetry, page).pipe(
    Layer.provide(docsBrowserDocumentLayer),
  );
  const fiber = Layer.launch(
    import.meta.env.DEV
      ? app.pipe(Layer.provide(Layer.unwrap(
          Effect.promise(() => import("@effect/ui-devtools")).pipe(
            Effect.map(({ DevTools }) => DevTools.layer({
              server: "http://127.0.0.1:4774",
              webMcp: false,
            })),
          ),
        )))
      : app,
  ).pipe(Effect.runFork);
  import.meta.hot?.dispose(() => { Effect.runFork(Fiber.interrupt(fiber)); });
}
