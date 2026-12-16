import { ComponentPickerOption } from "@/components/component-picker-option";
import { $formatQuote } from "@/components/editor/quote/quote";
import type { QuoteVariant } from "@/components/quote-variants";
import { blockTypeToBlockName } from "@/constants/blocks.data";

export function QuotePickerPlugin(variant: QuoteVariant | null) {
  const { label, icon } = blockTypeToBlockName[variant ?? "quote"];
  return new ComponentPickerOption(label, {
    icon,
    keywords: [
      "block quote",
      "blockquote",
      ...(variant ? [`quote ${variant}`, "alert", "callout"] : []),
    ],
    onSelect: (_, editor) => editor.update(() => $formatQuote(variant)),
  });
}
