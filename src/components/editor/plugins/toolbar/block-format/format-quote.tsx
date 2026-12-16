import { $formatQuote } from "@/components/editor/quote/quote";
import { quoteTypes } from "@/components/quote-variants";
import { useToolbarContext } from "@/components/toolbar-context";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { blockTypeToBlockName } from "@/constants/blocks.data";

export function FormatQuote() {
  const { activeEditor } = useToolbarContext();

  return [null, ...quoteTypes].map((variant) => {
    const { label, icon } = blockTypeToBlockName[variant ?? "quote"];
    return (
      <DropdownMenuItem
        key={variant ?? "quote"}
        onClick={() => {
          activeEditor.focus();
          activeEditor.update(() => $formatQuote(variant));
        }}
      >
        {icon}
        {label}
      </DropdownMenuItem>
    );
  });
}
