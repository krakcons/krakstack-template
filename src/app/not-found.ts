import { Schema } from "effect";
import { Html } from "effect/ui/html";
import { localizeHref } from "@/paraglide/runtime";
import { m } from "@/paraglide/messages";
import { pageHead } from "./page-head";

export const NotFoundPage = Html.component({
  name: "AppNotFound",
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: () => null,
  head: pageHead,
  view: (h) => h.main.class("mx-auto max-w-3xl p-8").children(
    h.h1.class("h1").children(m.app_page_not_found()),
    h.a.class("mt-4 inline-block underline").attr("href", localizeHref("/")).children(m.home_brand()),
  ),
});
