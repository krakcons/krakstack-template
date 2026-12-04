import { Option } from "effect";
import { Route } from "effect/ui";
import { deLocalizeUrl } from "@/paraglide/runtime";

export const AppRoute = Route.union({
  Admin: Route.make("/admin"),
  SignIn: Route.make("/sign-in"),
  TwoFactor: Route.make("/2fa"),
  ResetPassword: Route.make("/reset-password"),
  VerifyEmail: Route.make("/verify-email"),
  Home: Route.make("/"),
  Docs: Route.make("/docs/*"),
  LegacyAuth: Route.make("/auth"),
  NotFound: Route.make("/*"),
});

export const documentLocation = (url: string | URL) => {
  const { pathname, search } = deLocalizeUrl(url);
  return { pathname: pathname.replace(/\/+$/, "") || "/", search };
};

export const pageLocation = (url: string | URL) => {
  const props = documentLocation(url);
  const route = Option.getOrUndefined(AppRoute.parse(props.pathname));
  return { route: route ?? AppRoute.NotFound({ params: { "*": "" } }), ...props };
};
