import { Schema } from "effect";
import { UiSchema } from "effect/ui";

export const AppTheme = Schema.Literals(["light", "dark", "system"]).annotate({
  identifier: "AppTheme",
});

export const AppThemeSwitcherMessage = UiSchema.TaggedEnum({
  Picked: { value: AppTheme },
  Loaded: { value: AppTheme },
}).annotate({ identifier: "AppThemeSwitcherMessage" });
