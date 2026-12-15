"use client";

import {
  createDraftAction,
  getDraftAction,
  upsertDraftAction,
  type DraftWithoutContent,
} from "@/app/actions/drafts.action";
import {
  getPostAction,
  upsertPostAction,
  type BlogWithoutContent,
} from "@/app/actions/posts.action";
import { PostCard } from "@/components/blog/post-card";
import { Modal } from "@/components/modal";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  DraftSchema,
  PublishableDraftSchema,
  type DraftInput,
} from "@/schema/draft.schema";
import type { Blog, Draft } from "@/types/db.types";
import type { ToolComponentProps } from "@/types/tools.types";
import { Autocomplete } from "@base-ui/react/autocomplete";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircleIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { parseTags, tagCompletion } from "./tech-tags";

type CreateDraftProps = ToolComponentProps &
  (
    | {
        type?: undefined;
        id?: never;
        onSaved?: (draft: DraftWithoutContent) => void;
      }
    | {
        type: "draft";
        id: Draft["id"];
        onSaved?: (draft: Draft) => void;
      }
    | {
        type: "post";
        id: Blog["id"];
        onSaved?: (post: BlogWithoutContent) => void;
      }
  );

const DEFAULT_VALUES: DraftInput = {
  banner_image: null,
  description: null,
  level: 1,
  tags: null,
  title: "",
};

const PostMetadataSchema = PublishableDraftSchema.omit({ content: true });

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <div className="relative max-h-[80dvh] w-full overflow-y-auto px-4">
      {children}
    </div>
  );
}

function nullableString(value: string) {
  return value.trim() || null;
}

function toFormValues(
  record: Pick<
    DraftWithoutContent,
    "banner_image" | "description" | "level" | "tags" | "title"
  >,
): DraftInput {
  return {
    banner_image: record.banner_image,
    description: record.description,
    level: record.level ?? 1,
    tags: record.tags,
    title: record.title ?? "",
  };
}

function getPreviewBanner(value: string | null | undefined) {
  if (!value) return null;
  if (value.startsWith("/")) return value;

  try {
    new URL(value);
    return value;
  } catch {
    return null;
  }
}

type Session =
  | { values: DraftInput; id: number; error?: never }
  | { values: null; error?: string };

export function CreateDraft(props: CreateDraftProps) {
  const request = useRef(0);
  const [session, setSession] = useState<Session | null>(null);
  const recordLabel = props.type === "post" ? "post" : "draft";

  async function loadRecord() {
    const current = ++request.current;
    if (props.type === undefined) {
      setSession({ values: DEFAULT_VALUES, id: current });
      return;
    }
    setSession({ values: null });
    try {
      const result =
        props.type === "post"
          ? await getPostAction(props.id)
          : await getDraftAction(props.id);
      if (current !== request.current) return;
      setSession(
        result.success
          ? { values: toFormValues(result.data), id: current }
          : { values: null, error: result.error },
      );
    } catch {
      if (current === request.current)
        setSession({
          values: null,
          error: `Failed to fetch ${recordLabel}.`,
        });
    }
  }

  return (
    <Modal
      title={props.title}
      render={props.render}
      finalFocus={false}
      className="mx-4 sm:mx-12 lg:mx-24"
      wrapper={Wrapper}
      onOpenChange={(open) => {
        if (open) void loadRecord();
        else {
          request.current++;
          setSession(null);
        }
      }}
    >
      {({ close }) =>
        !session ? null : session.values ? (
          <MetadataForm
            record={props}
            baseline={session.values}
            close={close}
            onDone={() => {
              if (request.current === session.id) close();
            }}
          />
        ) : (
          <div
            className="flex min-h-72 flex-col items-center justify-center gap-4 py-8 text-center"
            aria-live="polite"
          >
            {session.error ? (
              <>
                <p role="alert" className="text-sm text-destructive">
                  {session.error}
                </p>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={close}>
                    Cancel
                  </Button>
                  <Button type="button" onClick={loadRecord}>
                    Try again
                  </Button>
                </div>
              </>
            ) : (
              <>
                <LoaderCircleIcon className="size-5 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Loading {recordLabel}...
                </p>
              </>
            )}
          </div>
        )
      }
    </Modal>
  );
}

function MetadataForm({
  record: props,
  baseline,
  close,
  onDone,
}: {
  record: CreateDraftProps;
  baseline: DraftInput;
  close: () => void;
  onDone: () => void;
}) {
  const submittingRef = useRef(false);
  const formId = useId();
  const { type } = props;
  const editing = type !== undefined;
  const recordLabel = type === "post" ? "post" : "draft";
  const [tagsInput, setTagsInput] = useState(
    () => baseline.tags?.join(", ") ?? "",
  );
  const [caret, setCaret] = useState(tagsInput.length);
  const completion = tagCompletion(tagsInput, caret);
  const form = useForm<DraftInput>({
    resolver: zodResolver(DraftSchema),
    defaultValues: baseline,
    mode: "onChange",
  });
  const { isSubmitting, isValid, isDirty } = form.formState;
  const preview = useWatch({ control: form.control });
  const validPost =
    type !== "post" || PostMetadataSchema.safeParse(preview).success;
  const canSubmit =
    !isSubmitting && isValid && validPost && (!editing || isDirty);

  async function onSubmit(values: DraftInput) {
    if (submittingRef.current || !canSubmit) return;

    submittingRef.current = true;
    const input: DraftInput = {
      ...values,
      banner_image: nullableString(values.banner_image ?? ""),
      description: nullableString(values.description ?? ""),
    };

    try {
      if (props.type === "post") {
        const result = await upsertPostAction(props.id, input);

        if (!result.success) {
          toast.error(result.error);
          return;
        }

        props.onSaved?.(result.data);
      } else if (props.type === "draft") {
        const result = await upsertDraftAction(props.id, input);

        if (!result.success) {
          toast.error(result.error);
          return;
        }

        props.onSaved?.(result.data);
      } else {
        const result = await createDraftAction(input);

        if (!result.success) {
          toast.error(result.error);
          return;
        }

        props.onSaved?.(result.data);
      }

      toast.success(
        editing
          ? `${type === "post" ? "Post" : "Draft"} updated.`
          : "Draft created.",
      );

      onDone();
    } catch {
      toast.error(
        editing
          ? `Failed to update ${recordLabel}.`
          : "Failed to create draft.",
      );
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <div className="flex w-full flex-col items-start gap-8 py-6 lg:flex-row">
      <form
        id={formId}
        onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
        className="min-w-0 w-full flex-1"
        noValidate
      >
        <fieldset disabled={isSubmitting} className="min-w-0 space-y-6">
          <FieldGroup>
            <Controller
              name="title"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-title`}>Title</FieldLabel>
                  <Input
                    {...field}
                    id={`${formId}-title`}
                    aria-invalid={fieldState.invalid}
                    placeholder="Understanding React Server Components"
                    autoComplete="off"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="description"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-description`}>
                    Description
                  </FieldLabel>
                  <Textarea
                    ref={field.ref}
                    id={`${formId}-description`}
                    name={field.name}
                    value={field.value ?? ""}
                    onBlur={(event) => {
                      field.onChange(nullableString(event.target.value));
                      field.onBlur();
                    }}
                    onChange={(event) =>
                      field.onChange(event.target.value || null)
                    }
                    aria-invalid={fieldState.invalid}
                    placeholder={`A short description of the ${recordLabel}...`}
                    className="min-h-24 resize-none"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="banner_image"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-banner`}>
                    Banner image
                  </FieldLabel>
                  <Input
                    ref={field.ref}
                    id={`${formId}-banner`}
                    name={field.name}
                    type="url"
                    value={field.value ?? ""}
                    onBlur={(event) => {
                      field.onChange(nullableString(event.target.value));
                      field.onBlur();
                    }}
                    onChange={(event) =>
                      field.onChange(event.target.value || null)
                    }
                    aria-invalid={fieldState.invalid}
                    placeholder="https://"
                    autoComplete="off"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="level"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-level`}>
                    Difficulty
                  </FieldLabel>
                  <Input
                    ref={field.ref}
                    id={`${formId}-level`}
                    name={field.name}
                    type="number"
                    min={1}
                    max={3}
                    step={1}
                    value={Number.isFinite(field.value) ? field.value : ""}
                    onBlur={field.onBlur}
                    onChange={(event) =>
                      field.onChange(event.target.valueAsNumber)
                    }
                    aria-invalid={fieldState.invalid}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
            <Controller
              name="tags"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`${formId}-tags`}>Tags</FieldLabel>
                  <Autocomplete.Root
                    items={completion.matches}
                    filter={null}
                    autoHighlight
                    openOnInputClick
                    value={tagsInput}
                    onValueChange={(value, details) => {
                      const next =
                        details.reason === "item-press"
                          ? completion.select(value)
                          : value;
                      setTagsInput(next);
                      setCaret(next.length);
                      field.onChange(parseTags(next));
                    }}
                  >
                    <Autocomplete.Input
                      render={<Input />}
                      ref={field.ref}
                      id={`${formId}-tags`}
                      name={field.name}
                      onBlur={field.onBlur}
                      onSelect={(event) =>
                        setCaret(
                          event.currentTarget.selectionStart ??
                            tagsInput.length,
                        )
                      }
                      aria-invalid={fieldState.invalid}
                      placeholder="react, typescript, nextjs"
                    />
                    <Autocomplete.Portal>
                      <Autocomplete.Positioner
                        sideOffset={4}
                        className="z-[60]"
                      >
                        <Autocomplete.Popup className="w-(--anchor-width) rounded-lg border bg-popover text-sm text-popover-foreground shadow-lg data-empty:hidden">
                          <Autocomplete.List className="max-h-[min(14rem,var(--available-height))] overflow-y-auto overscroll-contain p-1">
                            {(tag: string) => (
                              <Autocomplete.Item
                                key={tag}
                                value={tag}
                                className="cursor-pointer rounded-md px-2 py-1.5 data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                              >
                                {tag}
                              </Autocomplete.Item>
                            )}
                          </Autocomplete.List>
                        </Autocomplete.Popup>
                      </Autocomplete.Positioner>
                    </Autocomplete.Portal>
                  </Autocomplete.Root>
                  <FieldDescription>
                    Pick a technology or separate custom tags with commas.
                  </FieldDescription>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </FieldGroup>
          {!validPost && (
            // biome-ignore lint/a11y/useSemanticElements: false positive
            <p role="status" className="text-sm text-muted-foreground">
              Published posts require a title, description, banner image, at
              least one tag, and a whole-number difficulty from 1 to 3.
            </p>
          )}
        </fieldset>
        <div className="mt-8 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={close}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="success"
            size="lg"
            disabled={!canSubmit}
          >
            {isSubmitting ? (
              <LoaderCircleIcon className="size-4 animate-spin" />
            ) : editing ? (
              <PencilIcon className="size-4" />
            ) : (
              <PlusIcon className="size-4" />
            )}
            {editing ? "Save changes" : "Create Draft"}
          </Button>
        </div>
      </form>
      <div className="top-0 min-w-0 w-full flex-1 lg:sticky">
        <div className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Preview
        </div>
        <PostCard
          static
          title={preview.title}
          description={preview.description}
          level={preview.level}
          tags={preview.tags}
          banner_image={getPreviewBanner(preview.banner_image)}
          className="w-full"
        />
      </div>
    </div>
  );
}
