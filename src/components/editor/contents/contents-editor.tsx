import {
  $addUpdateTag,
  $createParagraphNode,
  $getNodeByKey,
  $getRoot,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $setSelection,
  HISTORY_PUSH_TAG,
  type LexicalEditor,
  type NodeKey,
  type RangeSelection,
} from "lexical";

import { $getMarkdownSource } from "../markdown-mode";
import { serializeContentsMarkdown } from "./contents-markdown";
import { $createContentsNode, $isContentsNode } from "./contents-node";
import { contentsDataSchema, type ContentsData } from "./contents-types";

export type ContentsTarget =
  | {
      type: "source";
      source: string;
      selection: RangeSelection | null;
    }
  | {
      type: "insert";
      insertionKey: NodeKey | null;
    }
  | {
      type: "update";
      nodeKey: NodeKey;
    };

export function $getContentsInsertionTarget(
  source: string | null,
): ContentsTarget {
  const selection = $getSelection();
  if (source !== null) {
    return {
      type: "source",
      source,
      selection: $isRangeSelection(selection) ? selection.clone() : null,
    };
  }
  const selectedNode = selection?.getNodes()[0];
  const topLevelNode = selectedNode?.getTopLevelElement();

  return {
    type: "insert",
    insertionKey:
      topLevelNode?.getKey() ?? $getRoot().getLastChild()?.getKey() ?? null,
  };
}

export function saveContents(
  editor: LexicalEditor,
  target: ContentsTarget,
  data: ContentsData,
): string | null {
  if (!editor.isEditable()) {
    return "The editor is read-only.";
  }

  const validation = contentsDataSchema.safeParse(data);

  if (!validation.success) {
    return validation.error.issues[0].message;
  }

  let error: string | null = null;

  editor.update(
    () => {
      if (target.type === "source") {
        if ($getMarkdownSource() !== target.source) {
          error =
            "The Markdown changed. Close the dialog and choose a new position.";
          return;
        }

        // Keep source mode as a single code block until the user switches back.
        $addUpdateTag(HISTORY_PUSH_TAG);
        const selection =
          target.selection ?? $getRoot().getFirstChildOrThrow().selectEnd();
        $setSelection(selection);
        selection.insertRawText(
          `\n\n${serializeContentsMarkdown(validation.data)}\n\n`,
        );
        return;
      }

      if (target.type === "update") {
        const node = $getNodeByKey(target.nodeKey);

        if (!$isContentsNode(node)) {
          error =
            "This contents block no longer exists. Close the dialog and insert a new one.";

          return;
        }

        $addUpdateTag(HISTORY_PUSH_TAG);
        node.setData(validation.data);

        return;
      }

      const root = $getRoot();

      const anchor =
        target.insertionKey === null
          ? null
          : $getNodeByKey(target.insertionKey);

      if (
        target.insertionKey !== null &&
        (!anchor || anchor.getParent()?.getKey() !== root.getKey())
      ) {
        error =
          "The insertion position changed. Close the dialog and choose a new position.";

        return;
      }

      $addUpdateTag(HISTORY_PUSH_TAG);

      const node = $createContentsNode(validation.data);

      if ($isParagraphNode(anchor) && anchor.isEmpty()) {
        anchor.replace(node);
      } else if (anchor) {
        anchor.insertAfter(node);
      } else {
        root.append(node);
      }

      const next = node.getNextSibling();

      if ($isParagraphNode(next)) {
        next.selectStart();

        return;
      }

      const paragraph = $createParagraphNode();

      node.insertAfter(paragraph);
      paragraph.select();
    },
    { discrete: true },
  );

  return error;
}
