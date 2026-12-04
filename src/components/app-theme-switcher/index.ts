import { Effect, Schema } from "effect";
import { Command, Component } from "effect/ui";
import { AppTheme, AppThemeSwitcherMessage as Message } from "./schema";

export const appThemeSwitcherOptions = {
  name: "AppThemeSwitcher",
  model: AppTheme,
  message: Message,
  restore: false,
} as const;

const applyTheme = (value: typeof AppTheme.Type) => {
  const prefersDark = matchMedia("(prefers-color-scheme: dark)").matches;
  const root = document.documentElement;
  root.dataset.theme = value;
  if (value === "dark" || (value === "system" && prefersDark)) root.classList.add("dark");
  else root.classList.remove("dark");
  root.style.colorScheme = root.classList.contains("dark") ? "dark" : "light";
};

const LoadTheme = Command.make("LoadAppTheme", {}, () => Effect.sync(() => {
  if (!globalThis.window) return Message.Loaded({ value: "system" });
  let value: typeof AppTheme.Type = "system";
  try {
    value = Schema.decodeUnknownOption(AppTheme)(localStorage.getItem("theme")).valueOrUndefined ?? "system";
  } catch {
    // Storage may be unavailable in private browser contexts.
  }
  applyTheme(value);
  return Message.Loaded({ value });
}));

const ChangeTheme = Command.make(
  "ChangeAppTheme",
  { args: { value: AppTheme } },
  ({ value }) => Effect.sync(() => {
    try {
      localStorage.setItem("theme", value);
    } catch {
      // The theme still applies for this page.
    }
    applyTheme(value);
  }),
);

export const appThemeSwitcherBehaviors = {
  init: ($: Component.Init<typeof AppTheme.Type, typeof Message.Type, never, unknown>) =>
    $.set("system").run(LoadTheme.make()),
  update: Component.define(appThemeSwitcherOptions).update({
    Loaded: ($, { value }) => $.set(value),
    Picked: ($, { value }) => $.set(value).run(ChangeTheme.make({ value }).pipe(Command.asNoop)),
  }),
};
