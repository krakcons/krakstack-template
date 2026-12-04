import { Effect, Schema } from "effect";
import { Command, Component } from "effect/ui";
import { Html } from "effect/ui/html";
import { KrakstackAuthProvider } from "@krak-stack/auth/auth-provider/html";
import { KrakstackProvider } from "@krak-stack/registry/krakstack-provider/html";
import { Loading } from "@krak-stack/registry/loading/html";
import { m } from "@/paraglide/messages";
import { getLocale, locales } from "@/paraglide/runtime";
import { Access } from "@/services/auth/access";

export const RouteProps = Schema.Struct({
  pathname: Schema.String,
  search: Schema.String,
}).annotate({ identifier: "AuthRouteProps" });

export const AuthProvider = KrakstackAuthProvider;

export const authProviderProps = (workspace = false) => ({
  locale: getLocale(),
  projectId: import.meta.env.VITE_KRAKSTACK_AUTH_PROJECT_ID,
  access: { apiKeyPermissions: Access.apiKeyPermissions },
  loadOrganizations: workspace,
  loadActiveOrganization: workspace,
  loadInvitations: workspace,
});

export { KrakstackProvider };
export const localeProps = () => ({ locale: getLocale(), locales });

export class NavigateDocument extends Command.Service<NavigateDocument>()("App/NavigateDocument", {
  args: { href: Schema.String, replace: Schema.optional(Schema.Boolean) },
  success: Component.Noop,
}) {
  static readonly layer = this.toLayer(({ href, replace }) =>
    Effect.sync(() => {
      const location = globalThis.window?.location;
      if (!location) return;
      const url = URL.parse(href, location.origin);
      if (!url || !["http:", "https:"].includes(url.protocol) || url.username || url.password)
        return;
      if (replace) location.replace(url.href);
      else location.assign(url.href);
    }).pipe(Effect.as(Component.noop)),
  );
}

export const Redirect = Html.component({
  name: "AuthRedirect",
  props: Schema.Struct({ href: Schema.String }).annotate({ identifier: "AuthRedirectProps" }),
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: ($) => $.set(null).run(NavigateDocument.make({ href: $.props.href, replace: true })),
  update: () => null,
  view: (h) => Loading(h, { props: { locale: getLocale(), variant: "centered" } }),
}).pipe(Component.provide(NavigateDocument.layer));

export const AuthLoading = <M>(h: Html.H<M>) =>
  Loading(h, { props: { variant: "centered", locale: getLocale() } });

export const AuthFailure = <M>(h: Html.H<M>) => h.p
  .attrs({ role: "alert" })
  .class("text-destructive p-6 text-center text-sm")
  .children(m.auth_load_error());
