import type { LexicalEditor } from "lexical";
import { createContext, useContext } from "react";

type ToolbarState = {
  activeEditor: LexicalEditor;
  blockType: string;
  setBlockType: (blockType: string) => void;
};

export const ToolbarContext = createContext<ToolbarState | null>(null);

export function useToolbarContext() {
  const toolbar = useContext(ToolbarContext);
  if (!toolbar) throw new Error("Missing ToolbarPlugin");
  return toolbar;
}
