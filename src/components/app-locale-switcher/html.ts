import { Schema } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { LocaleSwitcher } from "@krak-stack/registry/locale-switcher/html";
import { getLocale, locales } from "@/paraglide/runtime";
import { appLocaleSwitcherBehaviors, appLocaleSwitcherOptions } from "./index";
import { AppLocale, AppLocaleSwitcherMessage } from "./schema";

export const AppLocaleSwitcher = Html.component({
  ...appLocaleSwitcherOptions,
  children: () => ({
    menu: Component.child(LocaleSwitcher, {
      props: { locale: getLocale(), locales },
      onEmit: {
        LocaleChanged: ({ locale }) => AppLocaleSwitcherMessage.Picked({
          locale: Schema.decodeUnknownSync(AppLocale)(locale),
        }),
      },
    }),
  }),
}).make({
  ...appLocaleSwitcherBehaviors,
  view: (h) => h.children.menu(),
});
