import { $isCodeNode } from "@lexical/code";
import { $getRoot, $getState, createState } from "lexical";

// A regular fenced Markdown example can also be the first block of a post.
export const markdownMode = createState("markdownMode", {
  parse: (value) => value === true,
});

export function $getMarkdownSource() {
  const root = $getRoot();
  const first = root.getFirstChild();
  return root.getChildrenSize() === 1 &&
    $isCodeNode(first) &&
    $getState(first, markdownMode)
    ? first.getTextContent()
    : null;
}
