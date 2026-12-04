import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { locales } from "@/paraglide/runtime";

export const AppLocale = Schema.Literals(locales).annotate({
  identifier: "AppLocale",
});

export const AppLocaleSwitcherMessage = UiSchema.TaggedEnum({
  Picked: { locale: AppLocale },
}).annotate({ identifier: "AppLocaleSwitcherMessage" });
