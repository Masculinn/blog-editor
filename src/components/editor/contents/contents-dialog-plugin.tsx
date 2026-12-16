"use client";

import { $convertToMarkdownString } from "@lexical/markdown";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getNodeByKey, COMMAND_PRIORITY_EDITOR } from "lexical";
import { useEffect, useState } from "react";

import { $getMarkdownSource } from "../markdown-mode";
import { MARKDOWN_TRANSFORMERS } from "../transformers";
import { OPEN_CONTENTS_DIALOG_COMMAND } from "./contents-commands";
import { ContentsDialog } from "./contents-dialog";
import {
  $getContentsInsertionTarget,
  saveContents,
  type ContentsTarget,
} from "./contents-editor";
import { $isContentsNode } from "./contents-node";
import { createContentsSection, type ContentsData } from "./contents-types";

type ContentsSession = {
  id: string;
  target: ContentsTarget;
  data: ContentsData | Promise<ContentsData>;
};

async function initialContents(markdown: string): Promise<ContentsData> {
  try {
    const { contentsFromMarkdown } = await import("./contents-headings");
    return contentsFromMarkdown(markdown);
  } catch (error) {
    console.error("Could not read document headings", error);
    return { sections: [createContentsSection()] };
  }
}

export function ContentsDialogPlugin() {
  const [editor] = useLexicalComposerContext();
  const [session, setSession] = useState<ContentsSession | null>(null);

  useEffect(() => {
    return editor.registerCommand(
      OPEN_CONTENTS_DIALOG_COMMAND,
      (nodeKey) => {
        if (!editor.isEditable()) return false;

        if (nodeKey !== null) {
          const node = $getNodeByKey(nodeKey);
          if (!$isContentsNode(node)) return false;

          setSession({
            id: crypto.randomUUID(),
            target: { type: "update", nodeKey },
            data: node.getData(),
          });
          return true;
        }

        // Capture the current document after the picker removes the slash command.
        const source = $getMarkdownSource();
        const markdown =
          source ??
          $convertToMarkdownString(MARKDOWN_TRANSFORMERS, undefined, true);
        setSession({
          id: crypto.randomUUID(),
          target: $getContentsInsertionTarget(source),
          data: initialContents(markdown),
        });
        return true;
      },
      COMMAND_PRIORITY_EDITOR,
    );
  }, [editor]);

  if (!session) return null;

  return (
    <ContentsDialog
      key={session.id}
      initialData={session.data}
      isEditing={session.target.type === "update"}
      onClose={() => setSession(null)}
      onSave={(data) => saveContents(editor, session.target, data)}
    />
  );
}
