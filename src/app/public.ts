import { AccessTable } from "@krak-stack/registry/access/table/html";
import { AppBrand } from "@krak-stack/registry/app-brand/html";
import { Docs } from "@krak-stack/registry/docs/html";
import { DocsLocale, DocsRequest } from "@krak-stack/registry/docs/api";
import {
  LayoutDashboard,
} from "@krak-stack/registry/lucide-effect";
import { Schema } from "effect";
import { Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

import { AppLocaleSwitcher } from "@/components/app-locale-switcher/html";
import { AppThemeSwitcher } from "@/components/app-theme-switcher/html";
import { m } from "@/paraglide/messages";
import { getLocale, localizeHref } from "@/paraglide/runtime";
import { Access, getAccessLabels } from "@/services/auth/access";
import { NavigateDocument } from "./auth-provider";
import { pageHead } from "./page-head";

const linkClass = "hover:text-foreground rounded-sm text-muted-foreground underline-offset-4 hover:underline";
const controlClass = "inline-flex h-10 shrink-0 items-center justify-center rounded-md border px-4 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";
const primaryClass = "border-transparent bg-primary text-primary-foreground hover:bg-primary/85";
const outlineClass = "border-input bg-background text-foreground hover:bg-accent hover:text-accent-foreground";

const buttonLink = <Msg>(h: Html.H<Msg>, href: string, label: string, primary = false) =>
  h.a.attr("href", href).class(controlClass, primary ? primaryClass : outlineClass).children(label);

const brand = <Msg>(h: Html.H<Msg>, label: string, subtitle: string, href: string) =>
  h.a.attr("href", href).children(AppBrand(h, {
    props: { label, subtitle },
    slots: { icon: LayoutDashboard(h, { size: 16 }) },
  }));

export const HomePage = Html.component({
  name: "HomePage",
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  head: pageHead,
  view: (h) => {
    const locale = getLocale();
    const admin = localizeHref("/admin", { locale });
    return h.div.class("flex min-h-screen flex-col").children(
      h.header.class("bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-20 border-b backdrop-blur").children(
        h.nav.class("mx-auto flex min-h-14 max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2").children(
          brand(h, m.home_brand(), m.app_name(), localizeHref("/", { locale })),
          h.div.class("flex items-center gap-3 text-sm").children(
            h.a.attr("href", admin).class(linkClass).children(m.home_open_admin()),
            AppThemeSwitcher(h, {}),
            AppLocaleSwitcher(h, {}),
          ),
        ),
      ),
      h.main.class("mx-auto w-full max-w-5xl flex-1 px-4 py-16").children(
        h.section.class("grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center").children(
          h.div.class("flex flex-col gap-6").children(
            h.div.class("flex flex-col gap-3").children(
              h.p.class("text-muted-foreground text-sm font-medium").children(m.home_eyebrow()),
              h.h1.class("max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl").children(m.home_title()),
              h.p.class("text-muted-foreground max-w-2xl text-lg").children(m.home_description()),
            ),
            h.div.class("flex flex-col flex-wrap gap-3 sm:flex-row").children(
              buttonLink(h, admin, m.home_get_started(), true),
              buttonLink(h, localizeHref("/docs/permissions", { locale }), m.home_view_permissions()),
              buttonLink(h, "/api/docs", m.home_view_api_docs()),
            ),
          ),
          h.section.class("bg-card text-card-foreground flex flex-col gap-5 rounded-xl border p-6 shadow-xs").children(
            h.div.class("space-y-1.5").children(
              h.h2.class("font-semibold leading-none").children(m.home_card_title()),
              h.p.class("text-muted-foreground text-sm").children(m.home_card_description()),
            ),
            h.div.class("text-muted-foreground flex flex-col gap-3 text-sm").children(
              h.p.children(m.home_card_auth()),
              h.p.children(m.home_card_tasks()),
              h.p.children(m.home_card_i18n()),
            ),
          ),
        ),
      ),
    );
  },
});

const permissions = <Msg>(h: Html.H<Msg>, locale: typeof DocsLocale.Type) => {
  const localized = { locale };
  return h.section.attr("aria-labelledby", "permissions-matrix-title").class("mt-12 space-y-4 border-t pt-8").children(
    h.div.class("space-y-2").children(
      h.h2.attr("id", "permissions-matrix-title").class("scroll-mt-20 text-2xl font-semibold").children(m.docs_permissions_matrix_title({}, localized)),
      h.p.class("text-muted-foreground max-w-3xl leading-7").children(m.docs_permissions_matrix_description({}, localized)),
    ),
    AccessTable(h, { props: { access: Access, labels: getAccessLabels(locale), locale } }),
  );
};

const DocsMessage = UiSchema.TaggedEnum({
  SearchSelected: { href: Schema.String },
}).annotate({ identifier: "DocsMessage" });

export const DocsPage = Html.component({
  name: "DocsPage",
  props: DocsRequest.annotate({ identifier: "DocsPageProps" }),
  model: Schema.Null,
  message: DocsMessage,
  restore: false,
}).make({
  init: () => null,
  update: {
    SearchSelected: ($, { href }) => /^\/(?:en|fr)\/docs(?:\/[a-z0-9-]+)*$/.test(href)
      ? $.run(NavigateDocument.make({ href }))
      : $.model,
  },
  view: (h) => {
    const { locale, slug } = h.props;
    const localized = { locale };
    const href = (path: string) => localizeHref(path, localized);
    const docsLabel = m.docs_permissions_nav_label({}, localized);
    const tocLabel = m.docs_on_this_page({}, localized);
    return Docs(h, {
      props: {
        slug,
        locale,
        messages: {
          toc: tocLabel,
          loading: m.user_loading({}, localized),
          notFound: m.docs_not_found_title({}, localized),
          search: m.docs_search_label({}, localized),
          searchEmpty: m.docs_search_empty({}, localized),
          skip: m.docs_skip_to_content({}, localized),
          sections: {
            start: m.docs_section_start({}, localized),
            reference: m.docs_section_reference({}, localized),
            integration: m.docs_section_integration({}, localized),
          },
        },
        layout: {
          brand: { href: href("/"), label: "KrakStack", subtitle: docsLabel },
          repository: { href: "https://github.com/krakcons/krakstack-template", label: "GitHub" },
        },
      },
      onEmit: { Selected: DocsMessage.SearchSelected },
      slots: {
        brandIcon: LayoutDashboard(h, { size: 16 }),
        headerActions: [AppThemeSwitcher(h, {}), AppLocaleSwitcher(h, {})],
        body: slug === "permissions" ? permissions(h, locale) : undefined,
      },
    });
  },
}).pipe(Component.provide(NavigateDocument.layer));
