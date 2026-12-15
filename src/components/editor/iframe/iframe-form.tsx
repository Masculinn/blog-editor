import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useId, useState } from "react";
import {
  DEFAULT_SIZE,
  DEMO_ORIGIN,
  MAX_SIZE,
  MIN_SIZE,
  type IframeData,
  parseFrameInput,
  parseFrameUrl,
} from "./iframe-data";

type Props = {
  initial?: IframeData;
  onSave: (frame: IframeData) => void;
};

export function IframeForm({ initial, onSave }: Props) {
  const id = useId();
  const [src, setSrc] = useState(initial?.src ?? "");
  const url = parseFrameInput(src);
  const origin = parseFrameUrl(DEMO_ORIGIN)?.origin;
  const size = initial ?? DEFAULT_SIZE;

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!url) return;
        const fields = new FormData(event.currentTarget);
        onSave({
          src: url.href,
          title: String(fields.get("title") ?? "").trim() || undefined,
          width: Number(fields.get("width")),
          height: Number(fields.get("height")),
        });
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor={id}>Demo path or website URL</Label>
        <Input
          id={id}
          inputMode="url"
          placeholder="/demos/easing"
          aria-describedby={`${id}-hint`}
          value={src}
          onChange={(event) => setSrc(event.target.value)}
          aria-invalid={!!src && !url}
          required
        />
        <p
          id={`${id}-hint`}
          className="break-all text-xs text-muted-foreground"
        >
          {src && !url
            ? "Enter a path starting with / or a full HTTP or HTTPS URL without credentials."
            : url && url.origin !== origin
              ? "The blog will show this site as an external link."
              : (url?.href ?? `Paths open on ${origin}.`)}
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-title`}>Demo title (optional)</Label>
        <Input
          id={`${id}-title`}
          name="title"
          defaultValue={initial?.title}
          placeholder="Spring easing compared with linear motion"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor={`${id}-width`}>Width (%)</Label>
          <Input
            id={`${id}-width`}
            name="width"
            type="number"
            min={MIN_SIZE.width}
            max={MAX_SIZE.width}
            defaultValue={size.width}
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-height`}>Height (px)</Label>
          <Input
            id={`${id}-height`}
            name="height"
            type="number"
            min={MIN_SIZE.height}
            max={MAX_SIZE.height}
            defaultValue={size.height}
            required
          />
        </div>
      </div>
      <DialogFooter showCloseButton>
        <Button type="submit" disabled={!url}>
          {initial ? "Save changes" : "Embed website"}
        </Button>
      </DialogFooter>
    </form>
  );
}
