import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { $rootTextContent } from "@lexical/text";
import { startTransition, useEffect, useState } from "react";

interface CounterCharacterPluginProps {
  charset?: "UTF-8" | "UTF-16";
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 ** 2) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  }

  return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
};

export function CounterCharacterPlugin({
  charset = "UTF-16",
}: CounterCharacterPluginProps) {
  const [editor] = useLexicalComposerContext();

  const [text, setText] = useState(() =>
    editor.getEditorState().read($rootTextContent),
  );
  useEffect(() => {
    return editor.registerTextContentListener((content) => {
      startTransition(() => setText(content));
    });
  }, [editor]);

  const characters =
    charset === "UTF-8" ? new TextEncoder().encode(text).length : text.length;
  const fileSize = charset === "UTF-8" ? characters : characters * 2;
  const words = text.match(/\S+/g)?.length ?? 0;

  return (
    <div className="flex gap-2 whitespace-nowrap pl-2 font-secondary text-[10px] tracking-tighter text-muted-foreground">
      <p>{characters} characters</p>
      <span>|</span>
      <p>{words} words</p>
      <span>|</span>
      <p>{formatFileSize(fileSize)}</p>
    </div>
  );
}
