import { CheckCheck, CircleAlert, CircleX, Info } from "lucide-react";

export const quoteVariants = {
  info: { label: "Info", icon: Info, color: "text-sky-400" },
  success: { label: "Success", icon: CheckCheck, color: "text-emerald-400" },
  warning: { label: "Warning", icon: CircleAlert, color: "text-amber-400" },
  error: { label: "Error", icon: CircleX, color: "text-rose-400" },
};

export type QuoteVariant = keyof typeof quoteVariants;

export const quoteTypes = Object.keys(quoteVariants) as QuoteVariant[];

export function isQuoteVariant(value: unknown): value is QuoteVariant {
  return typeof value === "string" && Object.hasOwn(quoteVariants, value);
}
