import { useEffect } from "react";

import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $getSelection,
  $isRangeSelection,
  $setSelection,
  FOCUS_COMMAND,
  COMMAND_PRIORITY_LOW,
} from "lexical";

const TAB_TO_FOCUS_INTERVAL = 100;

export function TabFocusPlugin(): null {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    let lastTabKeyDownTimestamp = -Infinity;
    function trackTab(event: KeyboardEvent) {
      if (event.key === "Tab") lastTabKeyDownTimestamp = event.timeStamp;
    }
    window.addEventListener("keydown", trackTab, true);
    const unregister = editor.registerCommand(
      FOCUS_COMMAND,
      (event: FocusEvent) => {
        const selection = $getSelection();
        if ($isRangeSelection(selection)) {
          if (
            lastTabKeyDownTimestamp + TAB_TO_FOCUS_INTERVAL >
            event.timeStamp
          ) {
            $setSelection(selection.clone());
          }
        }
        return false;
      },
      COMMAND_PRIORITY_LOW,
    );
    return () => {
      unregister();
      window.removeEventListener("keydown", trackTab, true);
    };
  }, [editor]);

  return null;
}
