import { domOverride, DOMRenderExtension } from "@lexical/html";
import { QuoteNode } from "@lexical/rich-text";
import { $getState, configExtension } from "lexical";
import { quoteVariants } from "@/components/quote-variants";
import { quoteVariant } from "./quote";

export const QuoteExtension = configExtension(DOMRenderExtension, {
  overrides: [
    domOverride([QuoteNode], {
      $decorateDOM(node, _previous, dom) {
        const variant = $getState(node, quoteVariant);
        if (variant) {
          dom.dataset.quoteVariant = variant;
          dom.setAttribute("aria-label", quoteVariants[variant].label);
        } else {
          delete dom.dataset.quoteVariant;
          dom.removeAttribute("aria-label");
        }
      },
    }),
  ],
});
