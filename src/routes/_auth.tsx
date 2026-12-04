import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import { LayoutDashboard } from "lucide-react";
import { Schema } from "effect";
import { KrakstackAuthRequired } from "@krak-stack/auth/auth-provider/react";

import { AppBrand } from "@krak-stack/registry/app-brand/react";
import { Loading } from "@krak-stack/registry/loading/react";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { m } from "@/paraglide/messages";
import { getAuthSession } from "@/services/auth/client";

const RedirectPath = Schema.String.pipe(
  Schema.refine(
    (value): value is string =>
      value.startsWith("/") && !value.startsWith("//") && !value.includes("\\"),
    { message: "Redirect must be a same-origin path" },
  ),
).annotate({ identifier: "AuthRedirectPath" });

const AuthSearchSchema = Schema.toStandardSchemaV1(
  Schema.Struct({
    callbackURL: Schema.optional(RedirectPath),
    redirect: Schema.optional(RedirectPath),
    redirectTo: Schema.optional(RedirectPath),
    returnTo: Schema.optional(RedirectPath),
  }).annotate({ identifier: "AuthSearch" }),
);

const safeRedirect = (value: string | undefined) =>
  value?.startsWith("/") && !value.startsWith("//") ? value : "/admin";

export const Route = createFileRoute("/_auth")({
  validateSearch: AuthSearchSchema,
  ssr: false,
  beforeLoad: async ({ search, location }) => {
    if (location.pathname === "/sign-in") return;
    const session = await getAuthSession();

    if (session) {
      throw redirect({
        href: safeRedirect(search.redirect),
        reloadDocument: true,
      });
    }
  },
  component: AuthLayout,
});

function AuthLayout() {
  return (
    <KrakstackAuthRequired fallback={<Loading variant="centered" />}>
      <main className="bg-muted/30 relative flex min-h-svh items-center justify-center px-4 py-24">
        <Link to="/" className="absolute top-5 left-5 sm:top-7 sm:left-7">
          <AppBrand
            label={m.home_brand()}
            subtitle={m.app_name()}
            icon={LayoutDashboard}
          />
        </Link>
        <div className="absolute top-5 right-5 sm:top-7 sm:right-7">
          <LocaleSwitcher />
        </div>
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
    </KrakstackAuthRequired>
  );
}
