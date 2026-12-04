import type { AppDocsPage } from "./app-docs.ts";

export const docsMarkdownMetadata = (sourceFile: string, body: string) => {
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
  return { headings, searchText };
};
