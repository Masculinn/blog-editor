import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { $isCodeNode } from "@lexical/code";
import { $getNearestNodeFromDOMNode, type LexicalEditor } from "lexical";
import { CircleCheckIcon, CopyIcon } from "lucide-react";

interface Props {
  editor: LexicalEditor;
  getCodeDOMNode: () => HTMLElement | null;
}

export function CopyButton({ editor, getCodeDOMNode }: Props) {
  const { copied, copy } = useCopyToClipboard();

  async function handleClick(): Promise<void> {
    const codeDOMNode = getCodeDOMNode();

    if (!codeDOMNode) {
      return;
    }

    const content = editor.getEditorState().read(() => {
      const node = $getNearestNodeFromDOMNode(codeDOMNode);
      return $isCodeNode(node) ? node.getTextContent() : null;
    });
    if (content === null) return;

    await copy(content);
  }

  return (
    <button
      type="button"
      aria-label={copied ? "Copied" : "Copy code"}
      className="text-foreground/50 flex shrink-0 cursor-pointer items-center rounded border border-transparent bg-none p-1 uppercase"
      onClick={handleClick}
    >
      {copied ? (
        <CircleCheckIcon className="size-4" />
      ) : (
        <CopyIcon className="size-4" />
      )}
    </button>
  );
}
