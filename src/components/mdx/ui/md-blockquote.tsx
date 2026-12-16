import { cn } from "@/lib/utils";
import { cva } from "class-variance-authority";
import {
  isQuoteVariant,
  quoteVariants,
  type QuoteVariant,
} from "@/components/quote-variants";
import type { JSX } from "react";

type BlockquoteProps = JSX.IntrinsicElements["blockquote"] & {
  id?: string;
};

type VariantProps = Record<QuoteVariant, string>;

const blockquoteVariants = cva(
  "border-l-2 my-8 flex gap-3 flex-row items-center p-4 rounded-r-xl relative overflow-hidden z-50",
  {
    variants: {
      variant: {
        success: "dark:border-l-emerald-600 border-l-emerald-400",
        info: "dark:border-l-sky-600 border-l-sky-400",
        error: "dark:border-l-rose-600 border-l-rose-400",
        warning: "dark:border-l-amber-600 border-l-amber-400",
      } as const satisfies VariantProps,
    },
  },
);

const motionBlurVariants = cva(
  "absolute size-24 bg-linear-to-r blur-3xl -z-20 to-transparent",
  {
    variants: {
      variant: {
        success: "from-emerald-400/50",
        info: "from-sky-400/50",
        error: "from-rose-400/50",
        warning: "from-amber-400/50",
      } as const satisfies VariantProps,
    },
  },
);

export const MdBlockquote = (props: BlockquoteProps) => {
  const { id: idProp, className, children, ...rest } = props;

  const variant = isQuoteVariant(idProp) ? idProp : undefined;

  if (!variant) {
    return (
      <blockquote id={idProp} className={className} {...rest}>
        {children}
      </blockquote>
    );
  }

  const { icon: Icon, color } = quoteVariants[variant];

  return (
    <blockquote
      className={cn(blockquoteVariants({ variant }), className)}
      {...rest}
    >
      <Icon className={cn("size-5 shrink-0 mt-2 self-start z-30", color)} />
      {children}
      <div className={cn(motionBlurVariants({ variant }))} />
    </blockquote>
  );
};
