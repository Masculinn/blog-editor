import { CopyButton } from "@/components/code-button";
import debounce from "lodash/debounce";
import { $isCodeNode, CodeNode } from "@lexical/code";
import { getLanguageFriendlyName } from "@lexical/code-prism";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $getNearestNodeFromDOMNode, isHTMLElement } from "lexical";
import { type JSX, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const CODE_PADDING = 8;

interface Position {
  top: string;
  right: string;
}

function CodeActionMenuContainer({
  anchorElem,
}: {
  anchorElem: HTMLElement;
}): JSX.Element {
  const [editor] = useLexicalComposerContext();

  const [lang, setLang] = useState("");
  const [isShown, setShown] = useState<boolean>(false);
  const [shouldListenMouseMove, setShouldListenMouseMove] =
    useState<boolean>(false);
  const [position, setPosition] = useState<Position>({
    right: "0",
    top: "0",
  });

  const codeDOMNodeRef = useRef<HTMLElement | null>(null);

  function getCodeDOMNode(): HTMLElement | null {
    return codeDOMNodeRef.current;
  }

  useEffect(() => {
    if (!shouldListenMouseMove) return;
    const debouncedOnMouseMove = debounce(
      (event: MouseEvent) => {
        const { codeDOMNode, isOutside } = getMouseInfo(event);
        if (isOutside) {
          setShown(false);
          return;
        }

        if (!codeDOMNode) {
          return;
        }

        codeDOMNodeRef.current = codeDOMNode;

        const language = editor.getEditorState().read(() => {
          const node = $getNearestNodeFromDOMNode(codeDOMNode);
          return $isCodeNode(node) ? (node.getLanguage() ?? "") : null;
        });

        if (language !== null) {
          const { y: editorElemY, right: editorElemRight } =
            anchorElem.getBoundingClientRect();
          const { y, right } = codeDOMNode.getBoundingClientRect();
          setLang(language);
          setShown(true);
          setPosition({
            right: `${editorElemRight - right + CODE_PADDING}px`,
            top: `${y - editorElemY}px`,
          });
        }
      },
      50,
      { maxWait: 1000 },
    );
    document.addEventListener("mousemove", debouncedOnMouseMove);

    return () => {
      debouncedOnMouseMove.cancel();
      document.removeEventListener("mousemove", debouncedOnMouseMove);
    };
  }, [shouldListenMouseMove, anchorElem, editor]);

  useEffect(() => {
    const codeKeys = new Set<string>();
    return editor.registerMutationListener(
      CodeNode,
      (mutations) => {
        for (const [key, type] of mutations) {
          if (type === "created") codeKeys.add(key);
          if (type === "destroyed") codeKeys.delete(key);
        }
        if (!codeKeys.size) setShown(false);
        setShouldListenMouseMove(codeKeys.size > 0);
      },
      { skipInitialization: false },
    );
  }, [editor]);

  const codeFriendlyName = getLanguageFriendlyName(lang);

  return (
    <>
      {isShown ? (
        <div className="code-action-menu-container" style={position}>
          <div className="code-highlight-language">{codeFriendlyName}</div>
          <CopyButton editor={editor} getCodeDOMNode={getCodeDOMNode} />
        </div>
      ) : null}
    </>
  );
}

function getMouseInfo(event: MouseEvent): {
  codeDOMNode: HTMLElement | null;
  isOutside: boolean;
} {
  const target = event.target;

  if (isHTMLElement(target)) {
    const codeDOMNode = target.closest<HTMLElement>(
      "code.PlaygroundEditorTheme__code",
    );
    const isOutside = !(
      codeDOMNode ||
      target.closest<HTMLElement>("div.code-action-menu-container")
    );

    return { codeDOMNode, isOutside };
  } else {
    return { codeDOMNode: null, isOutside: true };
  }
}

export function CodeActionMenuPlugin({
  anchorElem = document.body,
}: {
  anchorElem: HTMLElement | null;
}): React.ReactPortal | null {
  if (!anchorElem) {
    return null;
  }

  return createPortal(
    <CodeActionMenuContainer anchorElem={anchorElem} />,
    anchorElem,
  );
}
