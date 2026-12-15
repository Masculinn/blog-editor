"use client";

import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import type { VariantProps } from "class-variance-authority";
import { Check, Copy } from "lucide-react";
import type { FC } from "react";
import { toast } from "sonner";
import { Button, type buttonVariants } from "../ui/button";

interface Props {
  className?: string;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  data: string;
  withToast?: boolean;
}

export const CopyCode: FC<Props> = ({
  className,
  variant,
  data,
  withToast,
}) => {
  const { copied, copy } = useCopyToClipboard();

  async function handleClick() {
    if ((await copy(data)) && withToast) toast.success("Copied to clipboard.");
  }

  const Icon = copied ? Check : Copy;

  return (
    <Button
      onClick={handleClick}
      className={className}
      variant={variant}
      aria-label="Copy code"
    >
      <Icon className="size-5" />
    </Button>
  );
};
