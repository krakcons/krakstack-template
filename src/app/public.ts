import { ProjectAccessMatrix } from "@krak-stack/auth/project-access-matrix/html";
import { AppBrand } from "@krak-stack/registry/app-brand/html";
import { CodeBlock } from "@krak-stack/registry/code-block/html";
import { DocsArticle, DocsLayout } from "@krak-stack/registry/docs/html";
import { createSeo } from "@krak-stack/registry/seo";
import {
  BookOpen, Bot, Braces, LayoutDashboard, ShieldCheck,
} from "@krak-stack/registry/lucide-effect";
import { Option, Schema } from "effect";
import { Component, Head, UiSchema } from "effect/ui";
import { Html, HtmlHead, Markdown } from "effect/ui/html";

import { AppLocaleSwitcher } from "@/components/app-locale-switcher/html";
import { AppThemeSwitcher } from "@/components/app-theme-switcher/html";
import { DocsPageData, docsBasePath, docsGithubUrl, docsLocales, docsSiteName } from "@/lib/app-docs";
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

const docsIcon = (value: string | undefined) => {
  switch (value) {
    case "lucide:book-open": return BookOpen;
    case "lucide:bot": return Bot;
    case "lucide:braces": return Braces;
    case "lucide:shield-check": return ShieldCheck;
    default: return undefined;
  }
};

const permissions = <Msg>(h: Html.H<Msg>, locale: DocsPageData["locale"]) => {
  const localized = { locale };
  return h.section.attr("aria-labelledby", "permissions-matrix-title").class("mt-12 space-y-4 border-t pt-8").children(
    h.div.class("space-y-2").children(
      h.h2.attr("id", "permissions-matrix-title").class("scroll-mt-20 text-2xl font-semibold").children(m.docs_permissions_matrix_title({}, localized)),
      h.p.class("text-muted-foreground max-w-3xl leading-7").children(m.docs_permissions_matrix_description({}, localized)),
    ),
    ProjectAccessMatrix(h, { props: { access: Access, labels: getAccessLabels(locale), locale } }),
  );
};

const DocsMessage = UiSchema.TaggedEnum({
  SearchSelected: { href: Schema.String },
}).annotate({ identifier: "DocsMessage" });

const docsHead = ({ locale, origin, page }: DocsPageData): ReadonlyArray<HtmlHead.Entry> => {
  const { meta, links } = createSeo({ origin, locales: docsLocales, defaultLocale: "en", siteName: docsSiteName })({
    title: `${page?.title ?? m.docs_permissions_nav_label({}, { locale })} | ${docsSiteName}`,
    description: page?.description ?? m.docs_description({}, { locale }),
    path: page?.path ?? docsBasePath,
    locale,
    type: "article",
  });
  return [
    HtmlHead.lang(locale),
    ...meta.flatMap((tag): ReadonlyArray<HtmlHead.Entry> => {
      if (tag.title !== undefined) return [Head.title(tag.title)];
      if (tag.content === undefined) return [];
      if (tag.name !== undefined) return [HtmlHead.meta({ name: tag.name, content: tag.content })];
      return [HtmlHead.meta({ property: tag.property, content: tag.content })];
    }),
    ...links.map((link) => {
      const hreflang = "hrefLang" in link ? link.hrefLang : undefined;
      return HtmlHead.link({ rel: link.rel, href: link.href, hreflang, key: hreflang });
    }),
  ];
};

export const DocsPage = Html.component({
  name: "DocsPage",
  props: DocsPageData,
  model: Schema.Null,
  message: DocsMessage,
  restore: false,
}).make({
  init: () => null,
  head: ({ props }) => docsHead(props),
  update: {
    SearchSelected: ($, { href }) => $.props.sections.some(({ pages }) => pages.some((page) =>
      localizeHref(page.path, { locale: $.props.locale }) === href
    ))
      ? $.run(NavigateDocument.make({ href }))
      : $.model,
  },
  view: (h) => {
    const { locale, page, sections, previous, next, results, query, pathname } = h.props;
    const localized = { locale };
    const href = (path: string) => localizeHref(path, localized);
    const docsLabel = m.docs_permissions_nav_label({}, localized);
    const onThisPage = m.docs_on_this_page({}, localized);
    const searchLabel = m.docs_search_label({}, localized);
    const headings = page?.headings ?? [];
    let headingIndex = 0;
    const groups = sections.map(({ id, pages }) => ({
      label: id === "start" ? m.docs_section_start({}, localized)
        : id === "reference" ? m.docs_section_reference({}, localized)
        : id === "integration" ? m.docs_section_integration({}, localized)
        : id,
      items: pages.map((item) => ({
        label: item.title, href: href(item.path), exact: true, icon: docsIcon(item.icon),
        description: item.description, searchText: item.searchText,
      })),
    }));
    const content = h.div.children(
        query && h.section.attr("aria-label", searchLabel).class("mb-8 space-y-2 rounded-lg border p-4").children(
          h.h2.class("font-semibold").children(m.docs_search_results({}, localized)),
          results.length ? h.ul.children(results.map((item) => h.li.key(item.path).children(
            h.a.attr("href", href(item.path)).class(linkClass).children(item.title),
          ))) : h.p.class("text-muted-foreground text-sm").children(m.docs_search_empty({}, localized)),
        ),
        page ? DocsArticle(h, {
          props: { title: page.title, description: page.description, headings, tocLabel: onThisPage },
          slots: { body: [
          Markdown.view(h, page.document, {
            views: {
              Heading: (h, heading, content) => {
                const details = heading.level === 2 || heading.level === 3 ? headings[headingIndex++] : undefined;
                return h.el(`h${heading.level}`).attrs({ id: details?.id, class: "scroll-mt-20" }).children(
                  content,
                  details && h.a.attrs({ href: `#${details.id}`, "aria-hidden": "true", tabindex: "-1" }).class("text-muted-foreground ml-2 no-underline").children("#"),
                );
              },
              Link: (h, link, content) => {
                const external = /^https?:\/\//.test(link.url);
                return h.a.attrs({
                  href: link.url === "/docs" || link.url.startsWith("/docs/") ? href(link.url) : link.url,
                  title: Option.getOrUndefined(link.title),
                  target: external ? "_blank" : undefined,
                  rel: external ? "noreferrer" : undefined,
                }).children(content);
              },
              CodeBlock: (h, block, index) => CodeBlock(h, {
                key: String(index),
                props: { code: block.value, language: Option.getOrUndefined(block.language), locale },
              }),
            },
          }).class("prose prose-zinc dark:prose-invert max-w-none wrap-break-word"),
          page.slug === "permissions" && permissions(h, locale),
          h.footer.class("mt-10 space-y-4 border-t pt-6").children(
            page.slug !== "api-access" && h.a.attr("href", `${docsGithubUrl}/edit/main/${page.sourceFile}`).class(linkClass, "text-sm").children(m.docs_edit_page({}, localized)),
            h.nav.attr("aria-label", docsLabel).class("grid grid-cols-2 gap-3").children(
              previous && buttonLink(h, href(previous.path), `${m.docs_previous({}, localized)}: ${previous.title}`),
              next && h.div.class("col-start-2 justify-self-end").children(buttonLink(h, href(next.path), `${m.docs_next({}, localized)}: ${next.title}`)),
            ),
          ),
          ] },
        }) : h.section.class("space-y-4").children(
          h.h1.class("text-3xl font-bold").children(m.docs_not_found_title({}, localized)),
          h.p.class("text-muted-foreground").children(m.docs_not_found_description({}, localized)),
          buttonLink(h, href(docsBasePath), m.docs_not_found_action({}, localized)),
        ),
    );
    return DocsLayout(h, {
      props: {
        locale, currentPath: href(pathname), groups,
        brand: { href: href("/"), label: docsSiteName, subtitle: docsLabel },
        repository: { href: docsGithubUrl, label: "GitHub" },
        searchLabel, searchEmpty: m.docs_search_empty({}, localized),
        skipLabel: m.docs_skip_to_content({}, localized),
      },
      onEmit: { Selected: DocsMessage.SearchSelected },
      slots: {
        brandIcon: LayoutDashboard(h, { size: 16 }),
        headerActions: [AppThemeSwitcher(h, {}), AppLocaleSwitcher(h, {})],
        content,
      },
    });
  },
}).pipe(Component.provide(NavigateDocument.layer));
