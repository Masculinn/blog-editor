import { ComponentPickerOption } from "@/components/component-picker-option";
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isParagraphNode,
  $isRangeSelection,
  $isRootNode,
  COMMAND_PRIORITY_HIGH,
  defineExtension,
  HISTORY_PUSH_TAG,
  PASTE_COMMAND,
} from "lexical";
import { PanelsTopLeftIcon } from "lucide-react";
import { type IframeData, parseDemoPaste } from "./iframe-data";
import { IframeForm } from "./iframe-form";
import { $createIframeNode, IframeNode } from "./iframe-node";

function $insertFrame(frame: IframeData, index: number, replaceEmpty: boolean) {
  const root = $getRoot();
  const target = root.getChildAtIndex(index);
  const node = $createIframeNode(frame);
  if (replaceEmpty && $isParagraphNode(target) && target.isEmpty()) {
    target.replace(node);
  } else {
    root.splice(index, 0, [node]);
  }
  const next = node.getNextSibling();
  if ($isParagraphNode(next)) {
    next.selectStart();
  } else {
    const paragraph = $createParagraphNode();
    node.insertAfter(paragraph);
    paragraph.selectStart();
  }
}

export const IframeExtension = defineExtension({
  name: "Iframe",
  nodes: [IframeNode],
  register: (editor) =>
    editor.registerCommand(
      PASTE_COMMAND,
      (event) => {
        if (!editor.isEditable() || !("clipboardData" in event)) return false;
        const clipboard = event.clipboardData;
        if (
          !clipboard ||
          clipboard.files.length ||
          clipboard.types.includes("application/x-lexical-editor")
        )
          return false;
        const frame = parseDemoPaste(clipboard.getData("text/plain"));
        if (!frame) return false;

        const selection = $getSelection();
        if (!$isRangeSelection(selection) || !selection.isCollapsed())
          return false;
        const anchor = selection.anchor.getNode();
        // A new document has no paragraph until the first input.
        const emptyRoot = $isRootNode(anchor) && anchor.isEmpty();
        const emptyParagraph =
          $isParagraphNode(anchor) &&
          anchor.isEmpty() &&
          $isRootNode(anchor.getParent());
        if (!emptyRoot && !emptyParagraph) return false;

        event.preventDefault();
        $insertFrame(
          frame,
          emptyRoot ? 0 : anchor.getIndexWithinParent(),
          emptyParagraph,
        );
        return true;
      },
      COMMAND_PRIORITY_HIGH,
    ),
});

export function IframePickerPlugin() {
  return new ComponentPickerOption("Iframe", {
    icon: <PanelsTopLeftIcon className="size-4" />,
    keywords: ["embed", "website", "netlify", "demo", "url"],
    onSelect: (_, editor, showModal) => {
      // The block picker removes its temporary paragraph when the modal opens.
      const anchor = $getSelection()?.getNodes()[0]?.getTopLevelElement();
      const empty = $isParagraphNode(anchor) && !anchor.getTextContentSize();
      const index =
        anchor && $isRootNode(anchor.getParent())
          ? anchor.getIndexWithinParent() + (empty ? 0 : 1)
          : $getRoot().getChildrenSize();
      showModal("Embed website", (onClose) => (
        <IframeForm
          onSave={(frame) => {
            if (!editor.isEditable()) return;
            editor.update(() => $insertFrame(frame, index, empty), {
              tag: HISTORY_PUSH_TAG,
            });
            onClose();
          }}
        />
      ));
    },
  });
}
