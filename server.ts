import { join } from "node:path";
import { Config, Effect, FileSystem, Layer } from "effect";
import { BunHttpServer, BunRuntime } from "@effect/platform-bun";
import { HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";

type Build = {
  readonly handler: (request: Request) => Promise<Response>;
  readonly dispose: () => Promise<void>;
};
const entry = "./dist/server/index.js";
const clientDirectory = "./dist/client";

const routes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const app: Build = yield* Effect.acquireRelease(
      Effect.promise(() => import(entry)),
      (build: Build) => Effect.promise(build.dispose),
    );
    const fs = yield* FileSystem.FileSystem;
    const assets = yield* fs.readDirectory(clientDirectory, { recursive: true });
    for (const asset of assets) {
      // Vite's index.html is the document template, not a public page.
      if (asset === "index.html") continue;
      const file = join(clientDirectory, asset);
      if ((yield* fs.stat(file)).type !== "File") continue;
      const response = HttpServerResponse.file(file, {
        headers: {
          "Cache-Control": asset.startsWith("assets/")
            ? "public, max-age=31536000, immutable"
            : "public, max-age=3600",
        },
      });
      yield* router.add("GET", `/${asset}`, response);
    }
    yield* router.add("*", "/*", (request) =>
      Effect.gen(function* () {
        const web = yield* HttpServerRequest.toWeb(request);
        return yield* Effect.promise(() => app.handler(web)).pipe(
          Effect.map(HttpServerResponse.fromWeb),
        );
      }),
    );
  }),
);

HttpRouter.serve(routes, { disableLogger: true }).pipe(
  Layer.provide(BunHttpServer.layerConfig({ port: Config.Port("PORT").pipe(Config.withDefault(3000)) })),
  Layer.launch,
  BunRuntime.runMain,
);
