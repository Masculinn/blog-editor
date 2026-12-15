import { Button } from "@/components/ui/button";
import { useEditorModal } from "@/components/use-modal";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { useLexicalEditable } from "@lexical/react/useLexicalEditable";
import { $getNodeByKey, HISTORY_PUSH_TAG, type NodeKey } from "lexical";
import { PencilIcon, Trash2Icon } from "lucide-react";
import type { IframeData } from "./iframe-data";
import { IframeForm } from "./iframe-form";
import { IframeNode } from "./iframe-node";
import { IframeRenderer } from "./iframe-renderer";

export function IframeBlock({
  frame,
  nodeKey,
}: {
  frame: IframeData;
  nodeKey: NodeKey;
}) {
  const [editor] = useLexicalComposerContext();
  const editable = useLexicalEditable();
  const [modal, showModal] = useEditorModal();

  function update(next: IframeData | null) {
    if (!editor.isEditable()) return;
    editor.update(
      () => {
        const node = $getNodeByKey(nodeKey);
        if (!(node instanceof IframeNode)) return;
        if (next) node.setFrame(next);
        else node.remove();
      },
      { tag: HISTORY_PUSH_TAG },
    );
  }

  return (
    <>
      {modal}
      <IframeRenderer
        frame={frame}
        onResize={
          editable ? (size) => update({ ...frame, ...size }) : undefined
        }
        actions={
          editable && (
            <>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Edit iframe"
                onClick={() =>
                  showModal("Edit website", (onClose) => (
                    <IframeForm
                      initial={frame}
                      onSave={(next) => {
                        update(next);
                        onClose();
                      }}
                    />
                  ))
                }
              >
                <PencilIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Delete iframe"
                onClick={() => update(null)}
              >
                <Trash2Icon />
              </Button>
            </>
          )
        }
      />
    </>
  );
}
