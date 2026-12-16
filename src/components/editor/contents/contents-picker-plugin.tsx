import { ComponentPickerOption } from "@/components/component-picker-option";
import { ListTreeIcon } from "lucide-react";

import { OPEN_CONTENTS_DIALOG_COMMAND } from "./contents-commands";

export function ContentsPickerPlugin() {
  return new ComponentPickerOption("Contents", {
    icon: <ListTreeIcon className="size-4" />,
    keywords: [
      "contents",
      "toc",
      "table of contents",
      "navigation",
      "sections",
    ],
    onSelect: (_, editor) => {
      editor.dispatchCommand(OPEN_CONTENTS_DIALOG_COMMAND, null);
    },
  });
}
