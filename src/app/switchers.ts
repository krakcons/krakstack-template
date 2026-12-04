import { Effect, Schema } from "effect";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { LocaleSwitcher } from "@krak-stack/registry/locale-switcher/html";
import { ThemeSwitcher, themes } from "@krak-stack/registry/theme-switcher/html";
import { getLocale, locales, setLocale } from "@/paraglide/runtime";
import { m } from "@/paraglide/messages";

const Locale = Schema.Literals(locales);
const Theme = Schema.Literals(themes);
const LocaleMessage = UiSchema.TaggedEnum({ Picked: { locale: Locale } });
const ChangeLocale = Command.make("ChangeAppLocale", { args: { locale: Locale } },
  ({ locale }) => Effect.sync(() => { void setLocale(locale); }));

export const AppLocaleSwitcher = Html.component({
  name: "AppLocaleSwitcher",
  model: Schema.Null,
  message: LocaleMessage,
  children: () => ({
    menu: Component.child(LocaleSwitcher, {
      props: { locale: getLocale(), locales },
      onEmit: {
        LocaleChanged: ({ locale }) => LocaleMessage.Picked({
          locale: Schema.decodeUnknownSync(Locale)(locale),
        }),
      },
    }),
  }),
}).make({
  init: () => null,
  update: { Picked: ($, { locale }) => $.run(ChangeLocale.make({ locale }).pipe(Command.asNoop)) },
  view: (h) => h.children.menu(),
});

const ThemeMessage = UiSchema.TaggedEnum({
  Picked: { value: Theme },
  Loaded: { value: Theme },
});

const applyTheme = (value: typeof Theme.Type) => {
  const prefersDark = matchMedia("(prefers-color-scheme: dark)").matches;
  const root = document.documentElement;
  root.dataset.theme = value;
  if (value === "dark" || (value === "system" && prefersDark)) root.classList.add("dark");
  else root.classList.remove("dark");
  root.style.colorScheme = root.classList.contains("dark") ? "dark" : "light";
};

const loadTheme = Command.make("LoadAppTheme", {}, () => Effect.sync(() => {
  if (!globalThis.window) return ThemeMessage.Loaded({ value: "system" });
  let value: typeof Theme.Type = "system";
  try {
    value = Schema.decodeUnknownOption(Theme)(localStorage.getItem("theme")).valueOrUndefined ?? "system";
  } catch {
    // Storage may be unavailable in private browser contexts.
  }
  applyTheme(value);
  return ThemeMessage.Loaded({ value });
}));

const changeTheme = Command.make("ChangeAppTheme", { args: { value: Theme } },
  ({ value }) => Effect.sync(() => {
    try {
      localStorage.setItem("theme", value);
    } catch {
      // The theme still applies for this page.
    }
    applyTheme(value);
  }));

export const AppThemeSwitcher = Html.component({
  name: "AppThemeSwitcher",
  model: Theme,
  message: ThemeMessage,
  restore: false,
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
      onEmit: { ThemeChanged: ({ value }) => ThemeMessage.Picked({ value }) },
    }),
  }),
}).make({
  init: ($) => $.set("system").run(loadTheme.make()),
  update: {
    Loaded: ($, { value }) => $.set(value),
    Picked: ($, { value }) => $.set(value).run(changeTheme.make({ value }).pipe(Command.asNoop)),
  },
  view: (h) => h.children.menu(),
});
