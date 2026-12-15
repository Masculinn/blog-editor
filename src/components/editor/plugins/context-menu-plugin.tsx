import { $isLinkNode, TOGGLE_LINK_COMMAND } from "@lexical/link";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  NodeContextMenuOption,
  NodeContextMenuPlugin,
  NodeContextMenuSeparator,
} from "@lexical/react/LexicalNodeContextMenuPlugin";
import {
  $getSelection,
  $isDecoratorNode,
  $isNodeSelection,
  $isRangeSelection,
  COPY_COMMAND,
  CUT_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  PASTE_COMMAND,
} from "lexical";
import {
  Clipboard,
  ClipboardType,
  Copy,
  Link2Off,
  Scissors,
  Trash2,
} from "lucide-react";
import type { JSX } from "react";
import { useMemo } from "react";
import { toast } from "sonner";

async function paste(editor: LexicalEditor, plainText: boolean) {
  const root = editor.getRootElement();
  if (!root) return;
  const data = new DataTransfer();
  try {
    if (plainText || !navigator.clipboard?.read) {
      data.setData("text/plain", await navigator.clipboard.readText());
    } else {
      const [item] = await navigator.clipboard.read();
      if (!item) return;
      for (const type of item.types) {
        const blob = await item.getType(type);
        if (type.startsWith("image/")) {
          data.items.add(new File([blob], "clipboard", { type }));
        } else {
          data.setData(type, await blob.text());
        }
      }
    }
  } catch {
    toast.error("Clipboard unavailable. Try the paste keyboard shortcut.");
    return;
  }

  if (root === editor.getRootElement() && editor.isEditable()) {
    editor.dispatchCommand(
      PASTE_COMMAND,
      new ClipboardEvent("paste", { clipboardData: data }),
    );
  }
}

export function ContextMenuPlugin(): JSX.Element {
  const [editor] = useLexicalComposerContext();

  const items = useMemo(() => {
    return [
      new NodeContextMenuOption(`Remove Link`, {
        $onSelect: () => {
          editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
        },
        $showOn: (node: LexicalNode) => $isLinkNode(node.getParent()),
        disabled: false,
        icon: <Link2Off className="size-4" />,
      }),
      new NodeContextMenuSeparator({
        $showOn: (node: LexicalNode) => $isLinkNode(node.getParent()),
      }),
      new NodeContextMenuOption(`Cut`, {
        $onSelect: () => {
          editor.dispatchCommand(CUT_COMMAND, null);
        },
        disabled: false,
        icon: <Scissors className="size-4" />,
      }),
      new NodeContextMenuOption(`Copy`, {
        $onSelect: () => {
          editor.dispatchCommand(COPY_COMMAND, null);
        },
        disabled: false,
        icon: <Copy className="size-4" />,
      }),
      new NodeContextMenuOption(`Paste`, {
        $onSelect: () => void paste(editor, false),
        disabled: false,
        icon: <Clipboard className="size-4" />,
      }),
      new NodeContextMenuOption(`Paste as Plain Text`, {
        $onSelect: () => void paste(editor, true),
        disabled: false,
        icon: <ClipboardType className="size-4" />,
      }),
      new NodeContextMenuSeparator(),
      new NodeContextMenuOption(`Delete Node`, {
        $onSelect: () => {
          const selection = $getSelection();
          if ($isRangeSelection(selection)) {
            const currentNode = selection.anchor.getNode();
            const ancestorNodeWithRootAsParent = currentNode
              .getParents()
              .at(-2);

            ancestorNodeWithRootAsParent?.remove();
          } else if ($isNodeSelection(selection)) {
            const selectedNodes = selection.getNodes();
            selectedNodes.forEach((node) => {
              if ($isDecoratorNode(node)) {
                node.remove();
              }
            });
          }
        },
        disabled: false,
        icon: <Trash2 className="size-4" />,
      }),
    ];
  }, [editor]);

  return (
    <NodeContextMenuPlugin
      className="text-popover-foreground backdrop-blur-lg min-w-36 overflow-hidden rounded-md border p-1 shadow-md outline-none z-998"
      itemClassName="relative w-full flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 z-999"
      separatorClassName="bg-border -mx-1 my-1 h-px"
      items={items}
      style={{
        zIndex: 999,
      }}
    />
  );
}
