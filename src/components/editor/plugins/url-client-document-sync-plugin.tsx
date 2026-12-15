"use client";

import { Badge, type badgeVariants } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { $getMarkdownSource } from "@/components/editor/markdown-mode";
import debounce from "lodash/debounce";
import { docFromHash, docToHash } from "@/lib/serialization";
import type { SyncStatus } from "@/store/document";
import { useDocumentStore } from "@/store/document.store";
import { serializedDocumentFromEditorState } from "@lexical/file";
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  type Transformer,
} from "@lexical/markdown";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import type { VariantProps } from "class-variance-authority";
import {
  CLEAR_HISTORY_COMMAND,
  SKIP_SCROLL_INTO_VIEW_TAG,
  SKIP_SELECTION_FOCUS_TAG,
  type EditorState,
} from "lexical";
import { CheckCheckIcon, ShieldAlertIcon } from "lucide-react";
import { useEffect, type ReactNode, type RefObject } from "react";

type UrlClientDocumentSyncPluginProps = {
  initialMarkdown?: string | null;
  transformers: Transformer[];
  shouldPreserveNewLinesInMarkdown?: boolean;
  debounceMs?: number;
  scrollContainerRef?: RefObject<HTMLDivElement | null>;
};

type EditorDocumentSnapshot = {
  hash: string;
  source: string;
};

const STATUS_CONFIG = {
  loading: {
    Component: <Spinner className="size-3" />,
    variant: "primary",
  },
  error: {
    Component: <ShieldAlertIcon className="size-3" />,
    variant: "destructive",
  },
  synced: {
    Component: <CheckCheckIcon className="size-3" />,
    variant: "success",
  },
  syncing: {
    Component: <Spinner className="size-3" />,
    variant: "primary",
  },
} as const satisfies Record<
  SyncStatus,
  {
    Component: ReactNode;
    variant: VariantProps<typeof badgeVariants>["variant"];
  }
>;

const URL_DOCUMENT_SYNC_TAG = "url-document-sync";

const DEFAULT_DEBOUNCE_MS = 5_000;

const CODE_LANGUAGE_ALIASES: Record<string, string> = {
  ts: "typescript",
  js: "javascript",
  tsx: "ts",
  jsx: "js",
};

function DocumentSyncBadge() {
  const syncStatus = useDocumentStore((state) => state.status);
  const { Component, variant } = STATUS_CONFIG[syncStatus];

  return (
    <Badge
      variant={variant}
      className="pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {Component}
      <span>{syncStatus}</span>
    </Badge>
  );
}

function normalizeExternalMarkdown(markdown: string): string {
  const normalizedLineEndings = markdown
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\u2028|\u2029/g, "\n");

  const lines = normalizedLineEndings.split("\n");

  let activeFenceLength: number | null = null;

  return lines
    .map((line) => {
      if (activeFenceLength !== null) {
        const closingMatch = line.match(/^([ \t]*)(`{3,})[ \t]*$/);

        if (closingMatch && closingMatch[2].length >= activeFenceLength) {
          activeFenceLength = null;

          return `${closingMatch[1]}${closingMatch[2]}`;
        }

        return line;
      }

      const openingMatch = line.match(/^([ \t]*)(`{3,})[ \t]*([\w-]+)?[ \t]*$/);

      if (!openingMatch) {
        return line;
      }

      const [, indentation, fence, rawLanguage] = openingMatch;

      activeFenceLength = fence.length;

      if (!rawLanguage) {
        return `${indentation}${fence}`;
      }

      const normalizedLanguage =
        CODE_LANGUAGE_ALIASES[rawLanguage.toLowerCase()] ?? rawLanguage;

      return `${indentation}${fence}${normalizedLanguage}`;
    })
    .join("\n");
}

function editorStateToMarkdown(
  editorState: EditorState,
  transformers: Transformer[],
  shouldPreserveNewLinesInMarkdown: boolean,
): string {
  return editorState.read(
    () =>
      $getMarkdownSource() ??
      $convertToMarkdownString(
        transformers,
        undefined,
        shouldPreserveNewLinesInMarkdown,
      ),
  );
}

async function createDocumentSnapshot(
  editorState: EditorState,
  transformers: Transformer[],
  shouldPreserveNewLinesInMarkdown: boolean,
): Promise<EditorDocumentSnapshot> {
  const document = serializedDocumentFromEditorState(editorState, {
    source: "editor",
  });

  const source = editorStateToMarkdown(
    editorState,
    transformers,
    shouldPreserveNewLinesInMarkdown,
  );

  const hash = await docToHash(document);

  return {
    hash,
    source,
  };
}

export function UrlClientDocumentSyncPlugin({
  initialMarkdown,
  transformers,
  shouldPreserveNewLinesInMarkdown = true,
  debounceMs = DEFAULT_DEBOUNCE_MS,
  scrollContainerRef,
}: UrlClientDocumentSyncPluginProps) {
  const setStatus = useDocumentStore((state) => state.setStatus);
  const publish = useDocumentStore((state) => state.publish);
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    let disposed = false;
    let revision = 0;
    let initialized = false;
    let scrollFrame = 0;

    function resetScroll() {
      scrollFrame = requestAnimationFrame(() => {
        scrollContainerRef?.current?.scrollTo({ top: 0, left: 0 });
      });
    }

    async function commit(state: EditorState) {
      const current = revision;
      try {
        const snapshot = await createDocumentSnapshot(
          state,
          transformers,
          shouldPreserveNewLinesInMarkdown,
        );
        if (disposed || current !== revision) return;
        const { pathname, search } = window.location;
        window.history.replaceState(
          window.history.state,
          "",
          pathname + search + snapshot.hash,
        );
        publish(snapshot);
      } catch {
        if (!disposed && current === revision) setStatus("error");
      }
    }

    const schedule = debounce(commit, debounceMs, { maxWait: debounceMs });
    const unregister = editor.registerUpdateListener(
      ({ editorState, dirtyElements, dirtyLeaves, tags }) => {
        if (!initialized || tags.has(URL_DOCUMENT_SYNC_TAG)) return;
        if (!dirtyElements.size && !dirtyLeaves.size) return;
        revision++;
        setStatus("syncing");
        schedule(editorState);
      },
    );

    async function initialize() {
      setStatus("loading");
      try {
        if (typeof initialMarkdown === "string") {
          const markdown = normalizeExternalMarkdown(initialMarkdown);
          editor.update(
            () => {
              $convertFromMarkdownString(
                markdown,
                transformers,
                undefined,
                shouldPreserveNewLinesInMarkdown,
              );
            },
            {
              tag: [
                URL_DOCUMENT_SYNC_TAG,
                SKIP_SCROLL_INTO_VIEW_TAG,
                SKIP_SELECTION_FOCUS_TAG,
              ],
              discrete: true,
            },
          );
          editor.dispatchCommand(CLEAR_HISTORY_COMMAND, undefined);
          initialized = true;
          resetScroll();
          setStatus("syncing");
          await commit(editor.getEditorState());
          return;
        }

        const hash = window.location.hash;
        if (hash.startsWith("#doc=")) {
          const document = await docFromHash(hash);
          if (disposed) return;
          if (document?.source === "editor") {
            const state = editor.parseEditorState(document.editorState);
            editor.setEditorState(state, { tag: SKIP_SCROLL_INTO_VIEW_TAG });
            editor.dispatchCommand(CLEAR_HISTORY_COMMAND, undefined);
            publish({
              hash,
              source: editorStateToMarkdown(
                state,
                transformers,
                shouldPreserveNewLinesInMarkdown,
              ),
            });
          }
        }
        initialized = true;
        resetScroll();
        setStatus("synced");
      } catch {
        if (disposed) return;
        initialized = true;
        setStatus("error");
      }
    }

    void initialize();
    return () => {
      disposed = true;
      unregister();
      schedule.cancel();
      cancelAnimationFrame(scrollFrame);
    };
  }, [
    editor,
    initialMarkdown,
    transformers,
    shouldPreserveNewLinesInMarkdown,
    debounceMs,
    scrollContainerRef,
    setStatus,
    publish,
  ]);

  return <DocumentSyncBadge />;
}
