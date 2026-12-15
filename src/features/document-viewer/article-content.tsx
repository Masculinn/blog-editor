"use client";

import { serializeMDXAction } from "@/app/actions/serialize.action";
import { MDXComponents } from "@/components/mdx/mdx-components";
import { isSerializedMDXWithError } from "@/lib/mdx/isSerializedMDXWithError";
import type { MDXRecord, SerializedMDXSource } from "@/lib/mdx/serializeMDX";
import { useDocumentStore } from "@/store/document.store";
import { MDXClient } from "next-mdx-remote-client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArticleErrorModal } from "./article-error-modal";

type Props = {
  content: string;
  scope: MDXRecord;
  initial: SerializedMDXSource;
};

export function ArticleContent({ content, scope, initial }: Props) {
  const source = useDocumentStore((state) => state.snapshot?.source ?? content);
  const [preview, setPreview] = useState<SerializedMDXSource | null>(null);

  useEffect(() => {
    if (source === content) return;
    let active = true;
    const timeout = window.setTimeout(async () => {
      try {
        const result = await serializeMDXAction(source, scope);
        if (active) setPreview(result);
      } catch {
        if (active) toast.error("Failed to serialize live MDX");
      }
    }, 100);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [source, content, scope]);

  const mdx = source === content ? initial : (preview ?? initial);
  if (isSerializedMDXWithError(mdx)) {
    return <ArticleErrorModal {...mdx.error} />;
  }

  return (
    <article className="relative px-8 leading-snug tracking-tight text-blog-muted">
      <MDXClient
        compiledSource={mdx.compiledSource}
        frontmatter={mdx.frontmatter}
        scope={mdx.scope}
        components={MDXComponents}
      />
    </article>
  );
}
