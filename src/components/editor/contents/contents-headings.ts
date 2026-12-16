import { toString as headingText } from "hast-util-to-string";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";

import remarkAttrsBrackets from "../../mdx/plugins/remark-attrs-plugin.ts";
import { createContentsSection, type ContentsData } from "./contents-types.ts";

// Use the preview's heading text and IDs, including explicit IDs and duplicate slugs.
const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkAttrsBrackets)
  .use(remarkRehype)
  .use(rehypeSlug);

export function contentsFromMarkdown(markdown: string): ContentsData {
  const tree = processor.runSync(processor.parse(markdown));
  const sections: ContentsData["sections"] = [];
  let sectionLevel = 0;

  visit(tree, "element", (node) => {
    if (!/^h[1-6]$/u.test(node.tagName) || !node.position) return;

    const label = headingText(node).replace(/\s+/gu, " ").trim();
    const anchor = node.properties.id;
    if (!label || !anchor) return;

    const level = Number(node.tagName[1]);
    const link = {
      id: crypto.randomUUID(),
      label,
      href: `#${anchor}`,
    };

    // Contents supports one sublink level. Keep all descendants in reading order.
    const section = sections.at(-1);
    if (section && level > sectionLevel) {
      section.children.push(link);
    } else {
      sections.push({ ...link, children: [] });
      sectionLevel = level;
    }
  });

  return { sections: sections.length ? sections : [createContentsSection()] };
}
