import { AccessTable } from "@krak-stack/registry/access/table/react";
import { Docs } from "@krak-stack/registry/docs/react";
import {
  ClientOnly,
  createFileRoute,
  notFound,
  redirect,
} from "@tanstack/react-router";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { ThemeSwitcher, useTheme } from "@/components/theme-switcher";
import { loadDocument } from "@/lib/app-docs";
import { m } from "@/paraglide/messages";
import { getLocale, localizeHref } from "@/paraglide/runtime";
import { Access, AccessLabels } from "@/services/auth/access";

export const Route = createFileRoute("/docs/{-$slug}")({
  loader: async ({ params }) => {
    const locale = getLocale();
    const { page, links, redirectTo } = await loadDocument({
      data: { locale, ...(params.slug && { slug: params.slug }) },
    });
    if (!page) throw notFound();
    if (redirectTo)
      throw redirect({
        href: localizeHref(redirectTo, { locale }),
        statusCode: 301,
      });
    return { page, links };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.page.title ?? m.docs_permissions_nav_label() },
      {
        name: "description",
        content: loaderData?.page.description ?? m.docs_description(),
      },
    ],
  }),
  component: DocsRoutePage,
});

function DocsRoutePage() {
  const initialData = Route.useLoaderData();
  const { page } = initialData;
  return (
    <Docs
      slug={page.slug}
      locale={page.locale}
      initialData={initialData}
      messages={{
        sections: {
          start: m.docs_section_start(),
          reference: m.docs_section_reference(),
          integration: m.docs_section_integration(),
        },
      }}
      options={{
        href: (path, locale) => localizeHref(path, { locale }),
        brand: {
          href: "/",
          label: "KrakStack",
          subtitle: m.docs_permissions_nav_label(),
        },
        repository: {
          href: "https://github.com/krakcons/krakstack-template",
          label: "GitHub",
        },
        headerActions: (
          <>
            <ClientOnly fallback={null}>
              <DocsThemeSwitcher />
            </ClientOnly>
            <LocaleSwitcher />
          </>
        ),
        afterBody: page.slug === "permissions" ? <PermissionsMatrix /> : null,
      }}
    />
  );
}

const PermissionsMatrix = () => (
  <section
    aria-labelledby="permissions-matrix-title"
    className="mt-12 space-y-4 border-t pt-8"
  >
    <h2 id="permissions-matrix-title" className="text-xl font-semibold">
      {m.docs_permissions_matrix_title()}
    </h2>
    <p className="text-muted-foreground max-w-3xl leading-7">
      {m.docs_permissions_matrix_description()}
    </p>
    <AccessTable access={Access} labels={AccessLabels} locale={getLocale()} />
  </section>
);

const DocsThemeSwitcher = () => {
  const { setTheme, theme } = useTheme();
  return <ThemeSwitcher value={theme} onChange={setTheme} />;
};
