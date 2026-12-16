import type { ElementTransformer } from "@lexical/markdown";
import { $createQuoteNode, $isQuoteNode, QuoteNode } from "@lexical/rich-text";
import { $setBlocksType } from "@lexical/selection";
import {
  $getRoot,
  $getSelection,
  $getState,
  $isParagraphNode,
  $isRangeSelection,
  $setState,
  createState,
} from "lexical";
import {
  isQuoteVariant,
  quoteTypes,
  type QuoteVariant,
} from "../../quote-variants.ts";

export const quoteVariant = createState("quoteVariant", {
  parse: (value) => (isQuoteVariant(value) ? value : null),
});

export function $formatQuote(variant: QuoteVariant | null) {
  const $createQuote = () =>
    $setState($createQuoteNode(), quoteVariant, variant);
  const root = $getRoot();
  if (root.isEmpty()) {
    const quote = $createQuote();
    root.append(quote);
    quote.selectStart();
    return;
  }

  const selection = $getSelection();
  if (!$isRangeSelection(selection)) return;
  $setBlocksType(selection, $createQuote);
}

const marker = String.raw`\[id=(['"])(${quoteTypes.join("|")})\1\][ \t]*`;

export const ALERT_QUOTE: ElementTransformer = {
  type: "element",
  dependencies: [QuoteNode],
  regExp: new RegExp(`^>[ \\t]+${marker}`, "u"),
  replace(parent, children, match, isImport) {
    const variant = match[2];
    if (!isQuoteVariant(variant)) return false;

    const quote = $setState($createQuoteNode(), quoteVariant, variant);
    quote.append(...children);
    parent.replace(quote);
    if (!isImport) quote.selectStart();
  },
  export(node, exportChildren) {
    if (!$isQuoteNode(node)) return null;
    const variant = $getState(node, quoteVariant);
    if (!variant) return null;

    const body = exportChildren(node).replaceAll("\n", "\n> ");

    // Separate adjacent blocks so Markdown doesn't absorb the next paragraph
    // or combine two different alerts into a single blockquote.
    const previous = node.getPreviousSibling();
    const next = node.getNextSibling();
    const before = $isQuoteNode(previous) && !$getState(previous, quoteVariant);
    const after =
      $isQuoteNode(next) || ($isParagraphNode(next) && !next.isEmpty());
    return `${before ? "\n" : ""}> [id='${variant}'] ${body}${after ? "\n" : ""}`;
  },
};

// Typing "> " already created a regular quote before the marker was entered.
export const QUOTE_TYPE_SHORTCUT: ElementTransformer = {
  ...ALERT_QUOTE,
  regExp: new RegExp(`^${marker}`, "u"),
  replace(parent, _children, match) {
    if (!$isQuoteNode(parent) || !isQuoteVariant(match[2])) return false;
    $setState(parent, quoteVariant, match[2]);
  },
};
