import { ProjectAccessMatrix } from "@krak-stack/auth/project-access-matrix/html";
import { AppBrand } from "@krak-stack/registry/app-brand/html";
import { CodeBlock } from "@krak-stack/registry/code-block/html";
import { Button } from "@/components/effectcn/button";
import { inputVariants } from "@/components/effectcn/input";
import {
  BookOpen, Bot, Braces, LayoutDashboard, ShieldCheck,
} from "@krak-stack/registry/lucide-effect";
import { Option, Schema } from "effect";
import { Html, Markdown } from "effect/ui/html";

import { DocsPageData, docsBasePath, docsGithubUrl, docsSiteName } from "@/lib/app-docs";
import { m } from "@/paraglide/messages";
import { getLocale, localizeHref } from "@/paraglide/runtime";
import { Access, getAccessLabels } from "@/services/auth/access";
import { AppLocaleSwitcher, AppThemeSwitcher } from "./switchers";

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

const HomePageProps = Schema.Struct({
  pathname: Schema.String,
  search: Schema.String,
}).annotate({ identifier: "HomePageProps" });
export type HomePageProps = typeof HomePageProps.Type;

export const HomePage = Html.component({
  name: "HomePage",
  props: HomePageProps,
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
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

const docsIcons = {
  "lucide:book-open": BookOpen,
  "lucide:bot": Bot,
  "lucide:braces": Braces,
  "lucide:shield-check": ShieldCheck,
};

const docsIcon = <Msg>(h: Html.H<Msg>, value: string | undefined) => {
  switch (value) {
    case "lucide:book-open": return docsIcons[value](h, { size: 16 });
    case "lucide:bot": return docsIcons[value](h, { size: 16 });
    case "lucide:braces": return docsIcons[value](h, { size: 16 });
    case "lucide:shield-check": return docsIcons[value](h, { size: 16 });
    default: return null;
  }
};

const toc = <Msg>(h: Html.H<Msg>, headings: NonNullable<DocsPageData["page"]>["headings"]) =>
  h.ul.class("space-y-2 text-sm").children(headings.map((heading) =>
    h.li.key(heading.id).class(heading.depth === 3 && "pl-4").children(
      h.a.attr("href", `#${heading.id}`).class(linkClass).children(heading.title),
    )
  ));

const permissions = (h: Html.H<never>, locale: DocsPageData["locale"]) => {
  const localized = { locale };
  return h.section.attr("aria-labelledby", "permissions-matrix-title").class("mt-12 space-y-4 border-t pt-8").children(
    h.div.class("space-y-2").children(
      h.h2.attr("id", "permissions-matrix-title").class("scroll-mt-20 text-2xl font-semibold").children(m.docs_permissions_matrix_title({}, localized)),
      h.p.class("text-muted-foreground max-w-3xl leading-7").children(m.docs_permissions_matrix_description({}, localized)),
    ),
    ProjectAccessMatrix(h, { props: { access: Access, labels: getAccessLabels(locale), locale } }),
  );
};

export const DocsPage = Html.component({
  name: "DocsPage",
  props: DocsPageData,
  model: Schema.Null,
  message: Schema.Never,
  restore: false,
}).make({
  init: () => null,
  update: () => null,
  view: (h) => {
    const { locale, page, sections, previous, next, results, query, pathname } = h.props;
    const localized = { locale };
    const href = (path: string) => localizeHref(path, localized);
    const docsLabel = m.docs_permissions_nav_label({}, localized);
    const onThisPage = m.docs_on_this_page({}, localized);
    const searchLabel = m.docs_search_label({}, localized);
    const headings = page?.headings ?? [];
    let headingIndex = 0;
    const navLink = (item: DocsPageData["results"][number]) => h.a
      .attrs({ href: href(item.path), "aria-current": item.path === page?.path ? "page" : undefined })
      .class("hover:bg-accent flex items-center gap-2 rounded-md px-2 py-1.5 text-sm aria-[current=page]:bg-accent aria-[current=page]:font-semibold")
      .children(docsIcon(h, item.icon), item.title);
    return h.div.class("min-h-screen").children(
      h.a.attr("href", "#docs-content").class("sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-30 focus:bg-background focus:p-2").children(m.docs_skip_to_content({}, localized)),
      h.header.class("bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-20 border-b backdrop-blur").children(
        h.div.class("mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6").children(
          brand(h, docsSiteName, docsLabel, href("/")),
          h.div.class("flex items-center gap-3 text-sm").children(
            h.a.attr("href", docsGithubUrl).class(linkClass).children("GitHub"),
            AppThemeSwitcher(h, {}),
            AppLocaleSwitcher(h, {}),
          ),
        ),
      ),
      h.div.class("mx-auto grid max-w-7xl gap-x-10 px-4 sm:px-6 md:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[12rem_minmax(0,1fr)_13rem]").children(
        h.aside.class("pt-5 md:sticky md:top-14 md:max-h-[calc(100svh-3.5rem)] md:self-start md:overflow-y-auto md:py-8").children(
          h.form.attrs({ action: href(page?.path ?? pathname), method: "get", role: "search", "aria-label": searchLabel }).class("mb-4 flex flex-wrap gap-2").children(
            h.input.attrs({ type: "search", name: "q", value: query, maxlength: "200", "aria-label": searchLabel, placeholder: searchLabel })
              .class(inputVariants({ class: "min-w-0 flex-1" })),
            Button(h, { props: { type: "submit" }, variant: "outline" }).children(m.docs_search_submit({}, localized)),
          ),
          h.nav.attr("aria-label", docsLabel).class("flex flex-wrap gap-x-6 gap-y-3 md:block md:space-y-5").children(
            sections.map((section) => h.div.key(section.id).class("min-w-0").children(
              h.p.class("text-muted-foreground px-2 pb-1 text-xs font-semibold").children(
                section.id === "start" ? m.docs_section_start({}, localized)
                  : section.id === "reference" ? m.docs_section_reference({}, localized)
                  : section.id === "integration" ? m.docs_section_integration({}, localized)
                  : section.id,
              ),
              h.ul.children(section.pages.map((item) => h.li.key(item.path).children(navLink(item)))),
            )),
          ),
        ),
        h.main.attrs({ id: "docs-content", tabindex: "-1" }).class("min-w-0 scroll-mt-24 py-8 sm:py-10").children(
          query && h.section.attr("aria-label", searchLabel).class("mb-8 space-y-2 rounded-lg border p-4").children(
            h.h2.class("font-semibold").children(m.docs_search_results({}, localized)),
            results.length ? h.ul.children(results.map((item) => h.li.key(item.path).children(navLink(item))))
              : h.p.class("text-muted-foreground text-sm").children(m.docs_search_empty({}, localized)),
          ),
          page ? h.article.children(
            h.header.class("mb-8 space-y-3").children(
              h.h1.class("text-4xl font-bold tracking-tight").children(page.title),
              h.p.class("text-muted-foreground max-w-3xl text-lg leading-7").children(page.description),
            ),
            headings.length > 0 && h.details.class("mb-8 rounded-lg border p-4 xl:hidden").children(
              h.summary.class("cursor-pointer text-sm font-semibold").children(onThisPage),
              h.div.class("mt-3").children(toc(h, headings)),
            ),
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
          ) : h.section.class("space-y-4").children(
            h.h1.class("text-3xl font-bold").children(m.docs_not_found_title({}, localized)),
            h.p.class("text-muted-foreground").children(m.docs_not_found_description({}, localized)),
            buttonLink(h, href(docsBasePath), m.docs_not_found_action({}, localized)),
          ),
        ),
        headings.length > 0 && h.nav.attr("aria-label", onThisPage).class("sticky top-14 hidden max-h-[calc(100svh-3.5rem)] self-start overflow-y-auto py-10 xl:block").children(
          h.p.class("mb-3 text-sm font-semibold").children(onThisPage),
          toc(h, headings),
        ),
      ),
    );
  },
});
