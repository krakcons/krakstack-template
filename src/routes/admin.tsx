import { createFileRoute, redirect, Outlet } from "@tanstack/react-router";
import { Bot, Braces, CheckSquare, History } from "lucide-react";
import { useSession } from "@krak-stack/auth/auth-provider/react";
import { AsyncResult } from "effect/reactivity";

import { OrganizationSwitcher } from "@krak-stack/auth/organization-switcher/react";
import { resolveSignIn } from "@krak-stack/auth";
import { UserButton } from "@krak-stack/auth/user-button/react";
import { useHasPermission } from "@krak-stack/auth/has-permission/react";

import { SidebarLayout } from "@krak-stack/registry/sidebar-layout/react";
import { WorkspaceOrganization } from "@/services/auth/client/organization";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";
import {
  authCallbackUrl,
  getAuthSession,
  authLoginUrl,
} from "@/services/auth/client";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { ThemeSwitcher, useTheme } from "@/components/theme-switcher";

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const session = await getAuthSession();

    const { emailHint, needsSignIn } = resolveSignIn({
      user: session?.user,
      search: location.searchStr,
    });
    if (!session || needsSignIn) {
      throw redirect({
        href: authLoginUrl(
          authCallbackUrl(location.publicHref),
          getLocale(),
          emailHint,
        ),
        reloadDocument: true,
      });
    }

    return { session };
  },
  component: Admin,
});

function Admin() {
  const { setTheme, theme } = useTheme();
  const canReadAudit = useHasPermission("audit:read");
  const session = AsyncResult.match(useSession(), {
    onInitial: () => null,
    onFailure: () => null,
    onSuccess: ({ value }) => value,
  });
  const organizationId = session?.session.activeOrganizationId;

  return (
    <SidebarLayout
      sidebarHeader={<OrganizationSwitcher className="w-full" side="right" />}
      groups={[
        {
          label: m.admin_sidebar_workspace,
          items: [
            {
              label: m.admin_sidebar_tasks,
              href: "/admin",
              exact: true,
              icon: CheckSquare,
            },
            ...(canReadAudit
              ? [{ label: m.audit_title, href: "/admin/audit", icon: History }]
              : []),
          ],
        },
        {
          label: m.admin_sidebar_integrations,
          items: [
            {
              label: m.admin_sidebar_rest_api,
              href: "/docs/api-access",
              icon: Braces,
            },
            {
              label: m.admin_sidebar_mcp,
              href: "/docs/mcp",
              icon: Bot,
            },
          ],
        },
      ]}
      headerActions={
        <>
          <ThemeSwitcher value={theme} onChange={setTheme} />
          <LocaleSwitcher />
          <UserButton />
        </>
      }
    >
      {organizationId ? (
        <WorkspaceOrganization
          key={`${session.user.id}:${organizationId}`}
          value={organizationId}
        >
          <Outlet />
        </WorkspaceOrganization>
      ) : (
        <p className="text-muted-foreground p-6">
          {m.organization_select_required()}
        </p>
      )}
    </SidebarLayout>
  );
}
