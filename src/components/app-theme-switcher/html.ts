import { Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { ThemeSwitcher } from "@krak-stack/registry/theme-switcher/html";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";
import { appThemeSwitcherBehaviors, appThemeSwitcherOptions } from "./index";
import { AppThemeSwitcherMessage as Message } from "./schema";

export const AppThemeSwitcher = Html.component({
  ...appThemeSwitcherOptions,
  children: ({ model }) => ({
    menu: Component.child(ThemeSwitcher, {
      props: {
        value: model,
        locale: getLocale(),
        messages: {
          [getLocale()]: {
            title: m.theme_switcher_label(),
            light: m.theme_light(),
            dark: m.theme_dark(),
            system: m.theme_system(),
          },
        },
      },
      onEmit: { ThemeChanged: ({ value }) => Message.Picked({ value }) },
    }),
  }),
}).make({
  ...appThemeSwitcherBehaviors,
  view: (h) => h.children.menu(),
});
