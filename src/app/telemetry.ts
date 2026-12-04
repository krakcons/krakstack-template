import { Layer } from "effect";
import { BrowserEvents } from "@krak-stack/registry/events/browser";
import { BrowserOtlp } from "@krak-stack/registry/opentelemetry/browser";
import { BrowserWebVitals } from "@krak-stack/registry/opentelemetry/web-vitals";
import { getLocale } from "@/paraglide/runtime";

export const browserTelemetry = Layer.mergeAll(
  BrowserEvents.layer({
    requireConsent: false,
    locale: getLocale,
    sanitizePath: (path) => path.replace(/(\/tasks)\/[^/]+/g, "$1/$taskId"),
  }),
  BrowserWebVitals.layer({ requireConsent: false }),
).pipe(
  Layer.provideMerge(
    BrowserOtlp.layer({
      serviceName: import.meta.env.DEV
        ? "krakstack-template-web-local"
        : "krakstack-template-web",
    }),
  ),
);
