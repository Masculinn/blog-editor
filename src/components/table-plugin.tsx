import { INSERT_TABLE_COMMAND } from "@lexical/table";
import type { LexicalEditor } from "lexical";
import type { JSX } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function InsertTableDialog({
  activeEditor,
  onClose,
}: {
  activeEditor: LexicalEditor;
  onClose: () => void;
}): JSX.Element {
  const [rows, setRows] = useState("5");
  const [columns, setColumns] = useState("5");
  const row = Number(rows);
  const column = Number(columns);
  const isDisabled =
    !Number.isInteger(row) ||
    row < 1 ||
    row > 500 ||
    !Number.isInteger(column) ||
    column < 1 ||
    column > 50;

  const onClick = () => {
    activeEditor.dispatchCommand(INSERT_TABLE_COMMAND, {
      columns,
      rows,
    });

    onClose();
  };

  return (
    <>
      <div className="grid gap-2">
        <Label htmlFor="table-modal-rows">Rows</Label>
        <Input
          id="table-modal-rows"
          placeholder="# of rows (1-500)"
          onChange={(e) => setRows(e.target.value)}
          value={rows}
          data-test-id="table-modal-rows"
          type="number"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="table-modal-columns">Columns</Label>
        <Input
          id="table-modal-columns"
          placeholder="# of columns (1-50)"
          onChange={(e) => setColumns(e.target.value)}
          value={columns}
          data-test-id="table-modal-columns"
          type="number"
        />
      </div>
      <DialogFooter data-test-id="table-model-confirm-insert">
        <Button disabled={isDisabled} onClick={onClick}>
          Confirm
        </Button>
      </DialogFooter>
    </>
  );
}
