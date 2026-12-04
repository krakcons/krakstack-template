import { Schema } from "effect";
import { Markdown, MarkdownParser } from "effect/ui/html";

import { getLocale } from "@/paraglide/runtime";

import {
  AppDocsPage,
  DocsFrontmatter,
  DocsLocale,
  type DocsPageData,
  docsBasePath,
  docsLocales,
  docsSections,
  matchesDocsSearch,
  normalizeDocsSearch,
} from "./app-docs";
import { apiGuide } from "./app-docs-api.server";
import { docsMarkdownMetadata } from "./app-docs-markdown";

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

type IndexedPage = AppDocsPage & { readonly searchText: string };

const modules = import.meta.glob<{
  default: Markdown.DocumentEncoded;
  frontmatter: unknown;
}>("../content/docs/**/*.md", { eager: true });
const sources = import.meta.glob<string>("../content/docs/**/*.md", {
  eager: true,
  import: "default",
  query: "?raw",
});
const local = Object.entries(modules).map(([file, { default: encoded, frontmatter }]): IndexedPage => {
  const sourceFile = file.replace(/^\.\./, "src");
  const fields = Schema.decodeUnknownSync(DocsFrontmatter)(frontmatter);
  const expectedPath = fields.slug === "overview" ? docsBasePath : `${docsBasePath}/${fields.slug}`;
  if (fields.path !== expectedPath) throw new Error(`${sourceFile} must use ${expectedPath}`);
  if (!sourceFile.startsWith(`src/content/docs/${fields.locale}/`)) {
    throw new Error(`File locale does not match frontmatter in ${sourceFile}`);
  }
  // The compiled document has no heading IDs or search text; use the same projection as the runtime guide.
  const body = sources[file].replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");
  return {
    ...fields,
    ...docsMarkdownMetadata(sourceFile, body),
    sourceFile,
    document: Markdown.decodeDocument(encoded),
  };
});

let cached: { origin: string; pages: ReadonlyArray<IndexedPage> } | undefined;
const loadAppDocsPages = (origin: string) => {
  if (cached?.origin === origin) return cached.pages;
  const pages = [...local];
  for (const locale of docsLocales) {
    if (local.some((page) => page.slug === "api-access" && page.locale === locale)) continue;
    const { body, title, description } = apiGuide(locale, new URL("/api/docs", origin).href);
    const sourceFile = `integrations/${locale}/api-access.mdx`;
    pages.push({
      sourceFile,
      slug: "api-access",
      path: `${docsBasePath}/api-access`,
      title,
      description,
      locale,
      section: "integration",
      icon: "lucide:braces",
      order: 11,
      type: "how-to",
      document: MarkdownParser.parseMarkdown(body, { islands: {} }),
      ...docsMarkdownMetadata(sourceFile, body),
    });
  }
  for (const page of pages) {
    for (const locale of docsLocales) {
      if (pages.filter((item) => item.slug === page.slug && item.locale === locale).length !== 1) {
        throw new Error(`${page.slug} must have exactly one ${locale} page`);
      }
    }
  }
  cached = { origin, pages: pages.sort((left, right) => left.order - right.order) };
  return cached.pages;
};

const navItem = ({ path, title, icon }: Pick<AppDocsPage, "path" | "title" | "icon">) =>
  icon === undefined ? { path, title } : { path, title, icon };

const searchItem = (page: AppDocsPage & { searchText: string }) => ({
  ...navItem(page),
  description: page.description,
  searchText: normalizeDocsSearch([page.title, page.description, page.searchText].join(" ")),
});

const docsPath = /^\/docs(?:\/([^/]+))?\/?$/;

export type DocsRouteResult =
  | { status: 301; location: string }
  | { status: 200 | 404; data: DocsPageData };

/** Resolve a de-localized path; the HTTP adapter owns any locale prefix on redirects. */
export const resolveDocsRoute = (
  pathname: string,
  locale: DocsLocale = getLocale(),
  search = "",
): DocsRouteResult => {
  const origin = docsOrigin();
  const pages = loadAppDocsPages(origin).filter((page) => page.locale === locale);
  const match = docsPath.exec(pathname);
  const slug = match?.[1] ?? "overview";
  const page = match
    ? pages.find((page) => page.slug === slug)
    : undefined;
  if (page && page.path !== pathname) return { status: 301, location: page.path };

  const index = page ? pages.indexOf(page) : -1;
  const previous = index > 0 ? pages[index - 1] : undefined;
  const next = index >= 0 ? pages[index + 1] : undefined;
  const query = new URLSearchParams(search).get("q")?.trim().slice(0, 200) ?? "";
  const searchItems = pages.map((page) => ({ section: page.section, item: searchItem(page) }));
  const matches = matchesDocsSearch(query);
  const results = query ? searchItems.filter(({ item }) => matches(item)).map(({ item }) => navItem(item)) : [];

  const sections = [...new Set([...docsSections, ...pages.map((page) => page.section)])]
    .map((id) => ({ id, pages: searchItems.filter(({ section }) => section === id).map(({ item }) => item) }))
    .filter(({ pages }) => pages.length > 0);
  const pageData = page && Schema.decodeSync(Schema.toType(AppDocsPage))(page);
  const data: DocsPageData = {
    origin,
    pathname,
    search,
    locale,
    sections,
    query,
    results,
  };
  return {
    status: page ? 200 : 404,
    data: Object.assign(
      data,
      pageData ? { page: pageData } : undefined,
      previous ? { previous: navItem(previous) } : undefined,
      next ? { next: navItem(next) } : undefined,
    ),
  };
};
