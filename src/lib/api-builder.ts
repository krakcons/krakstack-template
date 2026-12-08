import { Effect, Layer, Schema } from "effect";
import { HttpApiBuilder } from "effect/http-api";
import {
  ActorRequired,
  AuthMiddleware,
  proxyAuthHttpEffect,
} from "@krak-stack/auth/server";
import {
  healthHandler,
  HealthService,
} from "@krak-stack/registry/service-health";
import { FetchHttpClient, HttpRouter } from "effect/http";
import { SqlClient } from "effect/sql";

import { Api } from "@/api";
import { Docs } from "@krak-stack/registry/docs";
import { docsServiceLayer } from "@/lib/app-docs.server";
import { migrate } from "@/db/migrate";
import { databaseLayer } from "@/lib/database";
import { Access } from "@/services/auth/access";
import { onDeleteUser, onDeleteOrganization } from "@/services/auth/deletion";
import { Tasks } from "@/services/task";
import { tasksHandler } from "@/services/task/api.builder";
import { auditHandler } from "@/services/audit/api.builder";

const AuthUrl = Schema.String.pipe(
  Schema.refine((value): value is string => URL.canParse(value), {
    message: "KRAKSTACK_AUTH_URL must be a valid URL",
  }),
).annotate({ identifier: "KrakstackAuthUrl" });

const authProxyLayer = HttpRouter.add(
  "*",
  "/api/auth/*",
  proxyAuthHttpEffect(
    Schema.decodeUnknownSync(AuthUrl)(process.env.KRAKSTACK_AUTH_URL),
  ).pipe(Effect.orDie),
).pipe(HttpRouter.provideRequest(FetchHttpClient.layer));

const migrationLayer = Layer.effectDiscard(migrate);

const healthLayer = HttpApiBuilder.group(Api, "health", healthHandler).pipe(
  Layer.provideMerge(
    HealthService.layerWith({
      checks: {
        ready: [
          {
            name: "database",
            check: Effect.gen(function* () {
              const sql = yield* SqlClient.SqlClient;
              yield* sql`SELECT 1`;
              return HealthService.up();
            }).pipe(Effect.timeout("2 seconds")),
          },
        ],
      },
    }),
  ),
);

const httpApiLayer = HttpApiBuilder.layer(Api, {
  openapiPath: "/api/openapi.json",
}).pipe(
  Layer.provideMerge(healthLayer),
  Layer.provide(tasksHandler),
  Layer.provide(auditHandler),
  Layer.provide(
    HttpApiBuilder.group(Api, "docs", Docs.apiHandlers).pipe(
      Layer.provide(docsServiceLayer),
    ),
  ),
  Layer.provide(AuthMiddleware.layer({ onDeleteUser, onDeleteOrganization })),
  Layer.provide(ActorRequired.layer(Access)),
  Layer.provideMerge(Tasks.layer),
  Layer.provideMerge(migrationLayer),
  Layer.provide(databaseLayer),
);

export const apiLayer = Layer.mergeAll(httpApiLayer, authProxyLayer);
