"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

function fallbackCopy(text: string) {
  const input = document.createElement("textarea");
  const active = document.activeElement;
  input.value = text;
  input.style.position = "fixed";
  input.style.opacity = "0";
  document.body.appendChild(input);
  try {
    input.select();
    return document.execCommand("copy");
  } finally {
    input.remove();
    if (active instanceof HTMLElement) active.focus({ preventScroll: true });
  }
}

export function useCopyToClipboard() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy(text: string) {
    if (copied) return false;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      try {
        if (!fallbackCopy(text)) throw new Error("Copy failed");
      } catch {
        toast.error("Could not copy to clipboard.");
        return false;
      }
    }
    setCopied(true);
    return true;
  }
  return { copied, copy };
}
