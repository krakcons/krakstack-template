import { Schema } from "effect";
import { Markdown } from "effect/ui/html";

export const DocsLocale = Schema.Literals(["en", "fr"]).annotate({
  identifier: "DocsLocale",
});
export type DocsLocale = typeof DocsLocale.Type;
export const docsLocales = DocsLocale.literals;
export const docsBasePath = "/docs";
export const docsSiteName = "KrakStack";
export const docsGithubUrl = "https://github.com/krakcons/krakstack-template";
export const docsSections = ["start", "reference", "integration"] as const;

const DocsFields = Schema.Struct({
  slug: Schema.NonEmptyString,
  path: Schema.NonEmptyString,
  title: Schema.NonEmptyString,
  description: Schema.NonEmptyString,
  icon: Schema.optionalKey(Schema.String),
  order: Schema.Finite,
  locale: DocsLocale,
  section: Schema.String,
  type: Schema.Literals(["concept", "tutorial", "how-to", "reference", "runbook"]),
  createdAt: Schema.optionalKey(Schema.String),
  updatedAt: Schema.optionalKey(Schema.String),
});

export const DocsFrontmatter = Schema.Struct({
  ...DocsFields.fields,
  order: Schema.NumberFromString.check(Schema.isFinite()),
}).annotate({ identifier: "DocsFrontmatter" });

const DocsHeading = Schema.Struct({
  depth: Schema.Literals([2, 3]),
  id: Schema.String,
  title: Schema.String,
}).annotate({ identifier: "DocsHeading" });

const DocsNavItem = Schema.Struct({
  path: Schema.String,
  title: Schema.String,
  icon: Schema.optionalKey(Schema.String),
}).annotate({ identifier: "DocsNavItem" });

const DocsSearchItem = Schema.Struct({
  ...DocsNavItem.fields,
  description: Schema.String,
  searchText: Schema.String,
}).annotate({ identifier: "DocsSearchItem" });

export const normalizeDocsSearch = (value: string) =>
  value.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export const matchesDocsSearch = (query: string) => {
  const terms = normalizeDocsSearch(query.trim().slice(0, 200)).split(/\s+/);
  return ({ searchText }: typeof DocsSearchItem.Type) =>
    terms.every((term) => searchText.includes(term));
};

export const AppDocsPage = Schema.Struct({
  ...DocsFields.fields,
  sourceFile: Schema.String,
  headings: Schema.Array(DocsHeading),
  document: Markdown.Document,
}).annotate({ identifier: "AppDocsPage" });
export type AppDocsPage = typeof AppDocsPage.Type;

export const DocsPageData = Schema.Struct({
  origin: Schema.String,
  pathname: Schema.String,
  search: Schema.String,
  locale: DocsLocale,
  page: Schema.optionalKey(AppDocsPage),
  sections: Schema.Array(Schema.Struct({
    id: Schema.String,
    pages: Schema.Array(DocsSearchItem),
  })),
  previous: Schema.optionalKey(DocsNavItem),
  next: Schema.optionalKey(DocsNavItem),
  results: Schema.Array(DocsNavItem),
  query: Schema.String,
}).annotate({ identifier: "DocsPageData" });
export type DocsPageData = typeof DocsPageData.Type;
