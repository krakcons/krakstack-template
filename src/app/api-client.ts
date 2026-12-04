import { Effect } from "effect";
import { FetchHttpClient } from "effect/http";
import { HttpApiClient } from "effect/http-api";
import { Api } from "../api";

export const appApiClient = Effect.suspend(() =>
  HttpApiClient.make(Api, {
    baseUrl: globalThis.window?.location.origin ?? import.meta.env.VITE_SITE_URL,
  }),
).pipe(Effect.provide(FetchHttpClient.layer));
