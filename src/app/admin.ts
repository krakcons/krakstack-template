import { resolveSignIn } from "@krak-stack/auth";
import { AuthProviderState, provideAuth } from "@krak-stack/auth/auth-provider/html";
import { OrganizationSwitcher } from "@krak-stack/auth/organization-switcher/html";
import { UserButtonLive } from "@krak-stack/auth/user-button/html";
import { SidebarLayout, type NavGroup } from "@krak-stack/registry/sidebar-layout/html";
import { Redacted, Schema } from "effect";
import { AsyncResult } from "effect/reactivity";
import { Component, UiSchema, View } from "effect/ui";
import { Html } from "effect/ui/html";
import { Bot, Braces, ListTodo } from "@krak-stack/registry/lucide-effect";
import { AppLocaleSwitcher } from "@/components/app-locale-switcher/html";
import { AppThemeSwitcher } from "@/components/app-theme-switcher/html";
import { m } from "@/paraglide/messages";
import { getLocale, localizeHref } from "@/paraglide/runtime";
import { TasksPage } from "@/services/task/client/workspace";
import { authLoginUrl } from "./auth-location";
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

const AdminMessage = UiSchema.TaggedEnum({
  SignedOut: { href: Schema.String },
}).annotate({ identifier: "AdminWorkspaceMessage" });

const Workspace = Html.component({
  name: "AdminWorkspace",
  props: RouteProps,
  model: Schema.Null,
  message: AdminMessage,
  reads: { auth: { owner: AuthProviderState } },
  restore: false,
}).make({
  init: () => null,
  update: ($, { href }) => $.run(NavigateDocument.make({ href, replace: true })),
  view: (h) => {
    const locale = getLocale();
    const { session: sessionResult } = h.reads.auth;
    if (AsyncResult.isFailure(sessionResult)) return AuthFailure(h);
    if (AsyncResult.isInitial(sessionResult)) return AuthLoading(h);
    const session = Redacted.value(sessionResult.value);
    const currentPath = localizeHref(h.props.pathname);
    const { emailHint, needsSignIn, returnTo } = resolveSignIn({
      user: session?.user,
      search: h.props.search,
      returnTo: `${currentPath}${h.props.search}`,
    });
    if (!session || needsSignIn) {
      const login = new URL(authLoginUrl(returnTo ?? currentPath, locale, emailHint));
      return Redirect(h, { props: { href: localizeHref(`${login.pathname}${login.search}`) } });
    }

    const organizationId = session.session.activeOrganizationId;
    const adminHref = localizeHref("/admin");
    const workspaceKey = `${session.user.id}:${organizationId}`;
    const content: View.Content<typeof AdminMessage.Type, never> = organizationId
      ? TasksPage(h, { key: workspaceKey, props: { organizationId } })
      : h.p.class("text-muted-foreground p-6").children(m.organization_select_required());

    const groups: NavGroup[] = [
      {
        label: m.admin_sidebar_workspace(),
        items: [{ label: m.admin_sidebar_tasks(), href: adminHref, exact: true, icon: ListTodo }],
      },
      {
        label: m.admin_sidebar_integrations(),
        items: [
          { label: m.admin_sidebar_rest_api(), href: localizeHref("/docs/api-access"), icon: Braces },
          { label: m.admin_sidebar_mcp(), href: localizeHref("/docs/mcp"), icon: Bot },
        ],
      },
    ];
    return SidebarLayout(h, {
      props: { groups, currentPath, locale },
      slots: {
        sidebarHeader: OrganizationSwitcher(h, {
          props: { locale, className: "w-full admin-organization-trigger", side: "right" },
        }),
        headerActions: [
          AppThemeSwitcher(h, { props: {} }),
          AppLocaleSwitcher(h, { props: {} }),
          UserButtonLive(h, {
            props: { locale, signOutRedirect: localizeHref("/sign-in") },
            onEmit: (event) => event._tag === "SignedOut"
              ? AdminMessage.SignedOut({ href: event.href })
              : undefined,
          }),
        ],
        content,
      },
    });
  },
}).pipe(Component.provide(NavigateDocument.layer));

const AdminPageView = Html.component({
  name: "AdminPage",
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
      props: authProviderProps(true),
      view: () => Workspace(h, { props: h.props }),
    }),
  }),
});

export const AdminPage = provideAuth(AdminPageView);
