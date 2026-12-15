export type FrameSize = { width: number; height: number };
export type IframeData = FrameSize & { src: string; title?: string };

export const DEFAULT_SIZE: FrameSize = { width: 100, height: 420 };
export const MIN_SIZE: FrameSize = { width: 25, height: 160 };
export const MAX_SIZE: FrameSize = { width: 100, height: 1600 };

// Width follows the available article column. Height is in CSS pixels.
export function frameSize({ width, height }: FrameSize): FrameSize {
  return {
    width: Math.max(
      MIN_SIZE.width,
      Math.min(MAX_SIZE.width, Math.round(width)),
    ),
    height: Math.max(
      MIN_SIZE.height,
      Math.min(MAX_SIZE.height, Math.round(height)),
    ),
  };
}

export function parseFrameUrl(value: unknown): URL | null {
  if (typeof value !== "string") return null;
  const src = value.trim();
  if (!/^https?:\/\/[^/]/i.test(src) || /[\s\\]/.test(src)) return null;

  try {
    const url = new URL(src);
    return url.username || url.password ? null : url;
  } catch {
    return null;
  }
}

export const DEMO_ORIGIN =
  process.env.NEXT_PUBLIC_DEMO_ORIGIN?.trim() ||
  "https://justcodebase.netlify.app";

// Only the explicit /iframe form treats a path as a demo. Ordinary pasted
// paths (including snippets of code) should stay text.
export function parseFrameInput(text: string) {
  const src = text.trim();
  if (!src.startsWith("/")) return parseFrameUrl(src);
  const origin = parseFrameUrl(DEMO_ORIGIN)?.origin;
  if (!origin || src.startsWith("//")) return null;
  return parseFrameUrl(origin + src);
}

export function parseDemoPaste(
  text: string,
  demoOrigin = DEMO_ORIGIN,
): IframeData | null {
  const src = text.trim();
  const url = parseFrameUrl(/^https?:\/\//i.test(src) ? src : `https://${src}`);
  if (!url || url.origin !== parseFrameUrl(demoOrigin)?.origin) return null;
  return { src: url.href, ...DEFAULT_SIZE };
}

export function parseIframe(value: unknown): IframeData | null {
  if (!value || typeof value !== "object" || !("src" in value)) return null;
  const url = parseFrameUrl(value.src);
  if (!url) return null;

  const width = "width" in value ? Number(value.width) : NaN;
  const height = "height" in value ? Number(value.height) : NaN;
  const title =
    "title" in value && typeof value.title === "string"
      ? value.title.trim().replace(/\s+/g, " ")
      : "";
  return {
    src: url.href,
    ...(title && { title }),
    ...frameSize({
      width: Number.isFinite(width) ? width : DEFAULT_SIZE.width,
      height: Number.isFinite(height) ? height : DEFAULT_SIZE.height,
    }),
  };
}

function escapeAttribute(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function decodeAttribute(value: string) {
  return value
    .replaceAll("&quot;", '"')
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&");
}

export function serializeIframe({ src, width, height, title }: IframeData) {
  const label = title ? ` title="${escapeAttribute(title)}"` : "";
  return `<Iframe src="${escapeAttribute(src)}" width="${width}" height="${height}"${label} />`;
}

export const IFRAME_MARKDOWN =
  /^\s*<Iframe\s+src="([^"]+)"(?:\s+width="(\d+)")?(?:\s+height="(\d+)")?(?:\s+title="([^"]*)")?\s*\/>\s*$/;

export function parseIframeMatch(match: readonly string[]) {
  return parseIframe({
    src: decodeAttribute(match[1]),
    width: match[2],
    height: match[3],
    title: match[4] && decodeAttribute(match[4]),
  });
}
