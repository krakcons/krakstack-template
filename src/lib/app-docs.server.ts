import { BunFileSystem } from "@effect/platform-bun";
import { Docs } from "@krak-stack/registry/docs";
import { Layer } from "effect";
import { localizeHref } from "@/paraglide/runtime";

export const docsLayer = Docs.layer({
  contentDir: import.meta.env?.PROD ? "dist/client/content" : "public/content",
  cache: import.meta.env?.PROD ?? false,
  href: (path, locale) => localizeHref(path, { locale }),
}).pipe(Layer.provide(BunFileSystem.layer));
