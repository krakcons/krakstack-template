import { HttpApi, OpenApi } from "effect/http-api";
import { AuthMiddleware } from "@krak-stack/auth/server";
import { HealthApiGroup } from "@krak-stack/registry/service-health";
import { DocsApiGroup } from "@krak-stack/registry/docs/api";

import { TasksApiGroup } from "@/services/task/api.group";

export const Api = HttpApi.make("Api")
  .annotateMerge(
    OpenApi.annotations({
      title: "KrakStack API",
      version: "1.0.0",
      description: "API for the KrakStack template application",
    }),
  )
  .add(TasksApiGroup)
  .middleware(AuthMiddleware)
  .add(HealthApiGroup)
  .add(DocsApiGroup)
  .prefix("/api");
