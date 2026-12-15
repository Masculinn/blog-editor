import { ArticleContent } from "@/features/document-viewer/article-content";
import { ArticleCover } from "@/features/document-viewer/article-cover";
import { Editor } from "@/features/editor";
import { Tools } from "@/features/tools";
import { EditorBackground } from "@/features/tools/background";
import { db } from "@/lib/db/server";
import { serializeMDX } from "@/lib/mdx/serializeMDX";
import { cn } from "@/lib/utils";
import { DocumentProvider } from "@/store/document.store";
import type { Draft } from "@/types/db.types";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export type SearchParamsRecords = {
  id: string;
  viewer: string;
  draft: string;
};

interface Props {
  searchParams: Promise<Partial<SearchParamsRecords>>;
}

async function loadDocument(id: number, draft: boolean, viewer: boolean) {
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const table = db.from(draft ? "drafts" : "blog_posts");
  if (!viewer) {
    const { data } = await table.select("content").eq("id", id).single();
    if (!data) notFound();
    return { content: data.content ?? "", metadata: null };
  }
  const { data } = await table.select("*").eq("id", id).single();
  if (!data) notFound();
  const { content, ...metadata } = data;
  return { content: content ?? "", metadata };
}

async function Preview({
  content,
  scope,
}: {
  content: string;
  scope: Omit<Draft, "content">;
}) {
  const initial = await serializeMDX(content, scope);
  return <ArticleContent content={content} initial={initial} scope={scope} />;
}

export default async function Page({ searchParams }: Props) {
  const params = await searchParams;

  const postId = typeof params.id === "string" ? Number(params.id) : undefined;
  const isViewer = params.viewer === "true" && postId !== undefined;
  const draft = params.draft === "true";
  const { content, metadata } =
    postId === undefined
      ? { content: undefined, metadata: null }
      : await loadDocument(postId, draft, isViewer);

  return (
    <main className="w-full h-screen overflow-hidden items-center justify-center-safe py-16 px-36 flex flex-row relative isolate">
      <EditorBackground />
      <Tools className="w-xl bg-accent/20" />
      <DocumentProvider
        initialSource={content}
        key={`${draft ? "draft" : "post"}-${postId ?? "local"}`}
      >
        <Editor
          initialMarkdown={content}
          className={cn(
            "h-full w-7/12 p-3",
            isViewer ? "border-y border-l rounded-l-md " : "rounded-md border",
          )}
        />
        {metadata && (
          <div className="overflow-y-scroll scrollbar-custom w-5/12 h-full border rounded-r-md relative bg-background/65 ">
            <ArticleCover {...metadata} isDraft={draft} />
            <Suspense fallback={null}>
              <Preview content={content} scope={metadata} />
            </Suspense>
          </div>
        )}
      </DocumentProvider>
    </main>
  );
}
