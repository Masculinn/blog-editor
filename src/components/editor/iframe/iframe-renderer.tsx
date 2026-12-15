"use client";

import { ArrowUpRightIcon, GripIcon } from "lucide-react";
import { type ReactNode, useSyncExternalStore, useRef, useState } from "react";
import {
  type FrameSize,
  frameSize,
  type IframeData,
  parseIframe,
} from "./iframe-data";

type Props = {
  frame: IframeData;
  actions?: ReactNode;
  onResize?: (size: FrameSize) => void;
};

// The page origin is constant for the lifetime of the document.
const subscribeOrigin = () => () => {};
const readOrigin = () => window.location.origin;

export function IframeRenderer({ frame, actions, onResize }: Props) {
  const origin = useSyncExternalStore(subscribeOrigin, readOrigin, () => null);
  const [preview, setPreview] = useState<FrameSize>();
  const drag = useRef<
    (FrameSize & { x: number; y: number; available: number }) | null
  >(null);
  const container = useRef<HTMLDivElement>(null);
  const { width, height } = preview ?? frame;
  const url = new URL(frame.src);
  const title = frame.title || `Interactive demo from ${url.host}`;

  return (
    <div ref={container} className="w-full" contentEditable={false}>
      <div
        className="relative max-w-full overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm"
        style={{ width: `${width}%` }}
      >
        <div className="flex h-9 items-center gap-1 border-b bg-muted/40 px-1.5">
          <a
            href={frame.src}
            target="_blank"
            rel="noopener noreferrer"
            className="mr-auto flex min-w-0 items-center gap-1 px-1 text-xs text-muted-foreground hover:text-foreground"
            title={frame.src}
            aria-label={`Open ${title} in a new tab`}
          >
            <span className="truncate">{frame.title || url.host}</span>
            <ArrowUpRightIcon className="size-3.5 shrink-0" />
          </a>
          {actions}
        </div>
        <div style={{ height }} className="bg-white">
          {origin && (
            <iframe
              key={frame.src}
              title={title}
              allow="camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'"
              sandbox={
                url.origin === origin
                  ? "allow-scripts"
                  : "allow-scripts allow-same-origin"
              }
              referrerPolicy="no-referrer"
              loading="lazy"
              src={frame.src}
              className="block size-full border-0"
            />
          )}
        </div>
        <button
          type="button"
          aria-label="Resize iframe"
          title="Drag or use arrow keys to resize"
          className="absolute right-0 bottom-0 flex size-6 touch-none cursor-nwse-resize items-center justify-center rounded-tl-md border-t border-l bg-background/90 focus-visible:outline-2 focus-visible:-outline-offset-2"
          onPointerDown={(event) => {
            if (event.button !== 0 || !event.isPrimary || !container.current)
              return;
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = {
              width,
              height,
              x: event.clientX,
              y: event.clientY,
              available: container.current.clientWidth,
            };
            setPreview({ width, height });
          }}
          onPointerMove={(event) => {
            const start = drag.current;
            if (
              !start ||
              !event.currentTarget.hasPointerCapture(event.pointerId)
            )
              return;
            const dx = event.clientX - start.x;
            const dy = event.clientY - start.y;
            setPreview(
              frameSize({
                width: start.width + (dx * 100) / start.available,
                height: start.height + dy,
              }),
            );
          }}
          onLostPointerCapture={() => {
            drag.current = null;
            if (onResize && preview) {
              if (
                preview.width !== frame.width ||
                preview.height !== frame.height
              )
                onResize(preview);
              setPreview(undefined);
            }
          }}
          onKeyDown={(event) => {
            const dx =
              event.key === "ArrowRight"
                ? 5
                : event.key === "ArrowLeft"
                  ? -5
                  : 0;
            const dy =
              event.key === "ArrowDown"
                ? 20
                : event.key === "ArrowUp"
                  ? -20
                  : 0;
            if (!dx && !dy) return;
            event.preventDefault();
            event.stopPropagation();
            const size = frameSize({ width: width + dx, height: height + dy });
            if (onResize) onResize(size);
            else setPreview(size);
          }}
        >
          <GripIcon className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

export function MdIframe(props: unknown) {
  const frame = parseIframe(props);
  if (!frame) return null;
  return (
    <div className="my-6">
      <IframeRenderer
        key={`${frame.src}-${frame.width}-${frame.height}`}
        frame={frame}
      />
    </div>
  );
}
