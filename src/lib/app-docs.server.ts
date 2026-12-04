import { createSeo } from "@krak-stack/registry/seo";
import { Schema } from "effect";
import { MarkdownParser } from "effect/ui/html";

import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";

import {
  AppDocsPage,
  DocsFrontmatter,
  DocsLocale,
  type DocsPageData,
  docsBasePath,
  docsLocales,
  docsSections,
  docsSiteName,
  matchesDocsSearch,
  normalizeDocsSearch,
} from "./app-docs";
import { apiGuide } from "./app-docs-api.server";

const HttpOrigin = Schema.TemplateLiteral([
  Schema.Literals(["http", "https"]),
  "://",
  Schema.NonEmptyString,
]).annotate({ identifier: "DocsHttpOrigin" });

const docsOrigin = () => {
  const siteUrl = Schema.decodeUnknownSync(HttpOrigin)(
    process.env.VITE_SITE_URL ?? import.meta.env?.VITE_SITE_URL,
  );
  return Schema.decodeUnknownSync(HttpOrigin)(new URL(siteUrl).origin);
};

const compilePage = (
  sourceFile: string,
  frontmatter: typeof DocsFrontmatter.Type,
  body: string,
) => {
  const document = MarkdownParser.parseMarkdown(body, { islands: {} });
  const headings: AppDocsPage["headings"][number][] = [];
  Bun.markdown.render(body, {
    heading: (title, { id, level }) => {
      if (id && (level === 2 || level === 3)) {
        if (headings.some((heading) => heading.id === id)) {
          throw new Error(`Duplicate heading ${id} in ${sourceFile}`);
        }
        headings.push({ depth: level, id, title });
      }
      return "";
    },
  }, { headings: { ids: true }, noHtmlBlocks: true, noHtmlSpans: true });
  const searchText = Bun.markdown.render(body, {
    code: () => " ",
    paragraph: (text) => ` ${text} `,
    heading: (text) => ` ${text} `,
    listItem: (text) => ` ${text} `,
  }, { noHtmlBlocks: true, noHtmlSpans: true });
  return { ...frontmatter, document, headings, searchText, sourceFile };
};

const loadMdxPage = (sourceFile: string, source: string) => {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n\s*# (.+)\r?\n([\s\S]*)$/.exec(source);
  if (!match) throw new Error(`Missing frontmatter or title in ${sourceFile}`);
  const [, yaml, title, body] = match;
  const frontmatter = Schema.decodeUnknownSync(DocsFrontmatter)(Bun.YAML.parse(yaml));
  if (title.trim() !== frontmatter.title) {
    throw new Error(`Body title does not match frontmatter in ${sourceFile}`);
  }
  if (!sourceFile.startsWith(`src/content/docs/${frontmatter.locale}/`)) {
    throw new Error(`File locale does not match frontmatter in ${sourceFile}`);
  }
  return compilePage(sourceFile, frontmatter, body);
};

export const loadAppDocsPages = async (origin = docsOrigin()) => {
  const root = "src/content/docs";
  const local = await Promise.all(
    [...new Bun.Glob("**/*.mdx").scanSync({ cwd: root, onlyFiles: true })]
      .sort()
      .map(async (file) => {
        const sourceFile = `${root}/${file}`;
        return loadMdxPage(sourceFile, await Bun.file(sourceFile).text());
      }),
  );
  const pages = [...local];
  for (const locale of docsLocales) {
    if (local.some((page) => page.slug === "api-access" && page.locale === locale)) continue;
    const { body, title, description } = apiGuide(locale, new URL("/api/docs", origin).href);
    pages.push(compilePage(`integrations/${locale}/api-access.mdx`, {
      slug: "api-access",
      path: `${docsBasePath}/api-access`,
      title,
      description,
      locale,
      section: "integration",
      icon: "lucide:braces",
      order: 11,
      type: "how-to",
    }, body));
  }
  for (const page of pages) {
    const expectedPath = page.slug === "overview" ? docsBasePath : `${docsBasePath}/${page.slug}`;
    if (page.path !== expectedPath) throw new Error(`${page.sourceFile} must use ${expectedPath}`);
    for (const locale of docsLocales) {
      if (pages.filter((item) => item.slug === page.slug && item.locale === locale).length !== 1) {
        throw new Error(`${page.slug} must have exactly one ${locale} page`);
      }
    }
  }
  return pages.sort((left, right) => left.order - right.order);
};

const navItem = ({ path, title, icon }: Pick<AppDocsPage, "path" | "title" | "icon">) =>
  icon === undefined ? { path, title } : { path, title, icon };

const searchItem = (page: AppDocsPage & { searchText: string }) => ({
  ...navItem(page),
  description: page.description,
  searchText: normalizeDocsSearch([page.title, page.description, page.searchText, ...(page.tags ?? [])].join(" ")),
});

const docsPath = /^\/docs(?:\/([^/]+))?\/?$/;

export type DocsRouteResult =
  | { status: 301; location: string }
  | { status: 200 | 404; head: ReturnType<ReturnType<typeof createSeo>>; data: DocsPageData };

/** Resolve a de-localized path; the HTTP adapter owns any locale prefix on redirects. */
export const resolveDocsRoute = async (
  pathname: string,
  locale: DocsLocale = getLocale(),
  search = "",
): Promise<DocsRouteResult> => {
  const origin = docsOrigin();
  const pages = (await loadAppDocsPages(origin)).filter((page) => page.locale === locale);
  const match = docsPath.exec(pathname);
  const slug = match?.[1] ?? "overview";
  const page = match
    ? pages.find((page) => page.slug === slug)
      ?? pages.find((page) => page.legacySlugs?.includes(slug))
    : undefined;
  if (page && page.path !== pathname) return { status: 301, location: page.path };

  const index = page ? pages.indexOf(page) : -1;
  const previous = index > 0 ? pages[index - 1] : undefined;
  const next = index >= 0 ? pages[index + 1] : undefined;
  const query = new URLSearchParams(search).get("q")?.trim().slice(0, 200) ?? "";
  const searchItems = pages.map((page) => ({ section: page.section, item: searchItem(page) }));
  const matches = matchesDocsSearch(query);
  const results = query ? searchItems.filter(({ item }) => matches(item)).map(({ item }) => navItem(item)) : [];

  const head = createSeo({
    origin,
    locales: docsLocales,
    defaultLocale: "en",
    siteName: docsSiteName,
  })({
    title: `${page?.title ?? m.docs_permissions_nav_label({}, { locale })} | ${docsSiteName}`,
    description: page?.description ?? m.docs_description({}, { locale }),
    path: page?.path ?? docsBasePath,
    locale,
    type: "article",
  });
  const sections = [...new Set([...docsSections, ...pages.map((page) => page.section)])]
    .map((id) => ({ id, pages: searchItems.filter(({ section }) => section === id).map(({ item }) => item) }))
    .filter(({ pages }) => pages.length > 0);
  const pageData = page && Schema.decodeSync(Schema.toType(AppDocsPage))(page);
  const data: DocsPageData = {
    pathname,
    search,
    locale,
    sections,
    query,
    results,
  };
  return {
    status: page ? 200 : 404,
    head,
    data: Object.assign(
      data,
      pageData ? { page: pageData } : undefined,
      previous ? { previous: navItem(previous) } : undefined,
      next ? { next: navItem(next) } : undefined,
    ),
  };
};
