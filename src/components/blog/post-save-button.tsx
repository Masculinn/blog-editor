"use client";

import { updateDraftContent } from "@/app/actions/drafts.action";
import { updatePostContent } from "@/app/actions/posts.action";
import {
  useKeyboardShortcut,
  type KeyboardShortcut,
} from "@/hooks/use-keyboard-shortcut";
import { cn } from "@/lib/utils";
import settings from "@/settings/client";
import { useDocumentStore } from "@/store/document.store";
import { LoaderCircleIcon, SaveIcon, ShieldAlertIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";

type Props = {
  className?: string;
  contentId: number;
  isDraft: boolean;
};

const shortcut = settings.shortcuts.saveContent as unknown as KeyboardShortcut;

export function PostSaveButton({ className, contentId, isDraft }: Props) {
  // Preview headings can replace the URL fragment without changing the document.
  const { isSaving, savedSource, beginSave, finishSave, status, snapshot } =
    useDocumentStore((state) => state);

  const isSyncPending = status === "loading" || status === "syncing";
  const isBusy = isSaving || isSyncPending;
  const disabled =
    status !== "synced" ||
    isSaving ||
    !snapshot ||
    savedSource === snapshot.source;

  const label = isSaving
    ? "Saving…"
    : status === "loading"
      ? "Loading…"
      : status === "syncing"
        ? "Syncing…"
        : status === "error"
          ? "Sync failed"
          : "Save Changes";

  async function handleSave() {
    if (status !== "synced") {
      if (status === "error")
        toast.error("Cannot save while document sync has failed");
      else toast.info("Wait for the document to finish syncing");

      return;
    }

    if (!snapshot || !beginSave(snapshot)) {
      toast.info(`No changes to update the ${isDraft ? "draft" : "post"}`);
      return;
    }

    let saved: string | undefined;

    try {
      const updateContent = isDraft ? updateDraftContent : updatePostContent;

      const result = await updateContent(contentId, snapshot.source);

      if (!result.success) {
        return toast.error(`Failed to update ${isDraft ? "draft" : "post"}`, {
          description: result.error,
        });
      }

      saved = snapshot.source;
      toast.success(isDraft ? "Draft content updated" : "Post content updated");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "An unexpected error occurred. Please try again.";

      toast.error("Failed to save content", {
        description: message,
        duration: 5000,
      });
    } finally {
      finishSave(saved);
    }
  }

  useKeyboardShortcut(shortcut, handleSave, {
    allowInEditable: true,
    enabled: true,
  });

  return (
    <Button
      type="button"
      size="lg"
      className={cn("shrink-0 left-3 top-3 absolute", className)}
      disabled={disabled}
      variant={status === "error" ? "destructive" : "default"}
      aria-busy={isBusy}
      onClick={handleSave}
    >
      {isBusy ? (
        <LoaderCircleIcon className="size-4 animate-spin" />
      ) : status === "error" ? (
        <ShieldAlertIcon className="size-4" />
      ) : (
        <SaveIcon className="size-4" />
      )}
      {label}
    </Button>
  );
}
