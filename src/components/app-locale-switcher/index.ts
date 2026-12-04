import { Effect, Schema } from "effect";
import { Command, Component } from "effect/ui";
import { setLocale } from "@/paraglide/runtime";
import { AppLocale, AppLocaleSwitcherMessage } from "./schema";

export const appLocaleSwitcherOptions = {
  name: "AppLocaleSwitcher",
  model: Schema.Null,
  message: AppLocaleSwitcherMessage,
} as const;

const ChangeLocale = Command.make(
  "ChangeAppLocale",
  { args: { locale: AppLocale } },
  ({ locale }) => Effect.sync(() => { void setLocale(locale); }),
);

export const appLocaleSwitcherBehaviors = {
  init: () => null,
  update: Component.define(appLocaleSwitcherOptions).update({
    Picked: ($, { locale }) =>
      $.run(ChangeLocale.make({ locale }).pipe(Command.asNoop)),
  }),
};
