import { EmailAddress, resolveSignIn } from "@krak-stack/auth";
import {
  AuthProviderState,
  KrakstackAuthRequired,
  provideAuth,
} from "@krak-stack/auth/auth-provider/html";
import { getOAuthAuthorizationQuery } from "@krak-stack/auth/oauth/authorization";
import { ResetPasswordLive } from "@krak-stack/auth/reset-password/html";
import { SigninLive } from "@krak-stack/auth/signin/html";
import { TwoFactorLive } from "@krak-stack/auth/two-factor/html";
import { VerifyEmailLive } from "@krak-stack/auth/verify-email/html";
import { AppBrand } from "@krak-stack/registry/app-brand/html";
import { LayoutDashboard } from "@krak-stack/registry/lucide-effect";
import { Effect, Option, Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Command, Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { AppLocaleSwitcher } from "@/components/app-locale-switcher/html";
import { m } from "@/paraglide/messages";
import { getLocale, localizeHref } from "@/paraglide/runtime";
import { safeAuthReturnPath } from "./auth-location";
import {
  AuthFailure,
  AuthLoading,
  AuthProvider,
  authProviderProps,
  KrakstackProvider,
  localeProps,
  NavigateDocument,
  Redirect,
  RouteProps,
} from "./auth-provider";
import { pageHead } from "./page-head";

const redirectKeys = ["callbackURL", "redirect", "redirectTo", "returnTo"];
const safeSearch = (value: string) => {
  const search = new URLSearchParams(value);
  for (const key of redirectKeys) {
    const target = safeAuthReturnPath(search.get(key));
    if (target) search.set(key, target);
    else search.delete(key);
  }
  return search;
};

const relativeHref = (path: string, params: URLSearchParams) => {
  const search = params.toString();
  return search ? `${path}?${search}` : path;
};

const localizedReturnPath = (path: string) =>
  path.startsWith("/api/") ? path : localizeHref(path);

const authHandoff = (href: string) => {
  const path = href.split(/[?#]/, 1)[0];
  return path === "/2fa" || path === "/reset-password" || path === "/verify-email"
    ? localizeHref(href)
    : href;
};

const ConfirmationTime = Schema.NumberFromString.check(
  Schema.isInt(),
  Schema.isGreaterThan(0),
).annotate({ identifier: "AuthResetConfirmationTime" });
const confirmationTime = Schema.decodeUnknownOption(ConfirmationTime);

const AuthMessage = UiSchema.TaggedEnum({
  Navigate: { href: Schema.String },
  SigninStepChanged: {
    email: Schema.String,
    method: Schema.optional(Schema.Literals(["emailOtp", "password"])),
  },
}).annotate({ identifier: "AuthPageMessage" });

class SaveSigninStep extends Command.Service<SaveSigninStep>()("App/SaveSigninStep", {
  args: { email: Schema.String, method: Schema.optional(Schema.Literals(["emailOtp", "password"])) },
  success: Component.Noop,
}) {
  static readonly layer = this.toLayer(({ email, method }) =>
    Effect.sync(() => {
      if (!globalThis.window) return;
      const { history, location } = window;
      const url = new URL(location.href);
      url.searchParams.delete("email");
      if (email.trim()) url.searchParams.set("login_hint", email.trim());
      else url.searchParams.delete("login_hint");
      if (method) url.searchParams.set("method", method);
      else url.searchParams.delete("method");
      history.replaceState(history.state, "", url);
    }).pipe(Effect.as(Component.noop)),
  );
}

const AuthForm = Html.component({
  name: "AppAuthForm",
  props: RouteProps,
  model: Schema.Null,
  message: AuthMessage,
  reads: { auth: { owner: AuthProviderState } },
  restore: false,
}).make({
  init: () => null,
  update: {
    Navigate: ($, { href }) => $.run(NavigateDocument.make({ href })),
    SigninStepChanged: ($, args) => $.run(SaveSigninStep.make(args)),
  },
  view: (h) => {
    const locale = getLocale();
    const search = safeSearch(h.props.search);
    const signedQuery = getOAuthAuthorizationQuery(h.props.search);
    const oauthQuery = signedQuery ? Redacted.make(signedQuery) : undefined;
    const signedTarget = signedQuery ? `/api/auth/oauth2/authorize?${signedQuery}` : undefined;
    const requested = redirectKeys.map((key) => search.get(key)).find(Boolean);
    const target = requested ? localizedReturnPath(requested) : localizeHref("/admin");
    const sessionResult = h.reads.auth.session;
    const configResult = h.reads.auth.config;
    const session = AsyncResult.getOrElse(AsyncResult.map(sessionResult, Redacted.value), () => null);
    const { needsSignIn, returnTo, emailHint } = resolveSignIn({
      user: session?.user,
      search: search.toString(),
      returnTo: target,
    });
    const initialEmail = search.get("login_hint") ?? search.get("email") ?? emailHint;
    const method = search.get("method");
    const fallback = localizeHref("/admin");
    const redirectTo = signedTarget ?? (returnTo && !/\/(?:auth|sign-in|reset-password|2fa|verify-email)\/?$/.test(returnTo.split(/[?#]/, 1)[0] ?? "")
      ? returnTo
      : fallback);
    const linkParams = new URLSearchParams(search);
    for (const key of ["resetSentAt", "token", "error"]) linkParams.delete(key);
    const signInHref = localizeHref(relativeHref("/sign-in", linkParams));

    if (h.props.pathname === "/auth") {
      return Redirect(h, { props: { href: localizeHref(relativeHref("/sign-in", search)) } });
    }
    if (AsyncResult.isFailure(configResult) || AsyncResult.isFailure(sessionResult))
      return AuthFailure(h);
    if (AsyncResult.isInitial(configResult) || AsyncResult.isInitial(sessionResult))
      return AuthLoading(h);
    const token = h.props.pathname === "/reset-password" && search.get("token");
    if (!oauthQuery && session && !token &&
      (h.props.pathname !== "/sign-in" || !needsSignIn)) {
      return Redirect(h, { props: { href: redirectTo } });
    }

    let content;
    switch (h.props.pathname) {
      case "/2fa":
        content = TwoFactorLive(h, {
          props: { locale, signInHref, defaultRedirectTo: redirectTo, oauthQuery },
          onEmit: { Authenticated: ({ redirectTo: href }) => AuthMessage.Navigate({ href }) },
        });
        break;
      case "/reset-password": {
        const sentAt = Option.getOrUndefined(confirmationTime(search.get("resetSentAt")));
        const origin = globalThis.window?.location.origin ?? import.meta.env.VITE_SITE_URL;
        const callback = new URL(localizeHref(relativeHref("/reset-password", linkParams)), origin);
        content = ResetPasswordLive(h, {
          props: {
            locale,
            signInHref,
            initialEmail,
            token: token ? Redacted.make(token) : undefined,
            redirectTo: callback.href,
            confirmation: !token && Schema.is(EmailAddress)(initialEmail) && sentAt && sentAt <= Date.now()
              ? { email: initialEmail, resetSentAt: sentAt }
              : undefined,
          },
        });
        break;
      }
      case "/verify-email":
        content = VerifyEmailLive(h, {
          props: { locale, initialEmail, signInHref },
          onEmit: { Verified: () => AuthMessage.Navigate({ href: redirectTo }) },
        });
        break;
      default: {
        const origin = globalThis.window?.location.origin ?? import.meta.env.VITE_SITE_URL;
        const socialTarget = new URL(redirectTo, origin);
        if (signedTarget) {
          const prompts = socialTarget.searchParams.get("prompt")?.split(" ").filter((p) => p && p !== "login");
          if (prompts?.length) socialTarget.searchParams.set("prompt", prompts.join(" "));
          else socialTarget.searchParams.delete("prompt");
        }
        content = SigninLive(h, {
          props: {
            locale,
            defaultRedirectTo: redirectTo,
            projectId: search.get("projectId") ?? undefined,
            clientId: search.get("client_id") ?? undefined,
            organizationSlug: search.get("organization") ?? undefined,
            initialEmail,
            initialMethod: method === "emailOtp" || method === "password" ? method : undefined,
            search: search.toString(),
            oauthQuery,
            socialCallbackURL: socialTarget.href,
            errorCallbackURL: new URL(signInHref, origin).href,
          },
          onEmit: {
            Navigate: ({ href }) => AuthMessage.Navigate({ href: authHandoff(href) }),
            StepChanged: ({ email, method }) => AuthMessage.SigninStepChanged({ email, method }),
          },
        });
      }
    }

    return KrakstackAuthRequired(h, { props: {}, slots: { content, fallback: AuthLoading(h) } });
  },
}).pipe(Component.provide([NavigateDocument.layer, SaveSigninStep.layer]));

const AuthPageView = Html.component({
  name: "AuthPage",
  props: RouteProps,
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  head: pageHead,
  view: (h) => KrakstackProvider(h, {
    props: localeProps(),
    view: () => AuthProvider(h, {
      props: authProviderProps(),
      view: () => h.main
        .class("bg-muted/30 relative flex min-h-svh items-center justify-center px-4 py-24")
        .children(
          h.a.class("absolute top-5 left-5 sm:top-7 sm:left-7").attr("href", localizeHref("/"))
            .children(AppBrand(h, {
              props: { label: m.home_brand(), subtitle: m.app_name() },
              slots: { icon: LayoutDashboard(h) },
            })),
          h.div.class("absolute top-5 right-5 sm:top-7 sm:right-7")
            .children(AppLocaleSwitcher(h, { props: {} })),
          h.div.class("w-full max-w-md").children(AuthForm(h, { props: h.props })),
        ),
    }),
  }),
});

export const AuthPage = provideAuth(AuthPageView);
