import type { ElementTransformer } from "@lexical/markdown";
import { $isTextNode } from "lexical";
import { IFRAME_MARKDOWN, parseIframeMatch } from "./iframe-data";
import { $createIframeNode, IframeNode } from "./iframe-node";

export const IFRAME_TRANSFORMER: ElementTransformer = {
  type: "element",
  dependencies: [IframeNode],
  export: (node) => (node instanceof IframeNode ? node.getTextContent() : null),
  regExp: IFRAME_MARKDOWN,
  replace: (paragraph, children, match, isImport) => {
    const frame = parseIframeMatch(match);
    if (!frame) {
      // Lexical removes the matched prefix before calling the transformer.
      if (isImport && $isTextNode(children[0]))
        children[0].setTextContent(match[0]);
      return false;
    }
    if (isImport) paragraph.replace($createIframeNode(frame));
    else paragraph.insertBefore($createIframeNode(frame));
  },
};
