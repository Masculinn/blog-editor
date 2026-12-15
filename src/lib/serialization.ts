import type { SerializedDocument } from "@lexical/file";

function encodeBase64Url(bytes: Uint8Array) {
  if (typeof bytes.toBase64 === "function") {
    return bytes.toBase64({ alphabet: "base64url", omitPadding: true });
  }
  // Keep the argument list bounded for large documents on older browsers.
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  }
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function decodeBase64Url(value: string) {
  if (typeof Uint8Array.fromBase64 === "function") {
    return Uint8Array.fromBase64(value, { alphabet: "base64url" });
  }
  const binary = atob(value.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export async function docToHash(doc: SerializedDocument): Promise<string> {
  const { lastSaved, ...content } = doc;
  const stream = new Blob([JSON.stringify(content)])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  return `#doc=${encodeBase64Url(bytes)}`;
}

export async function docFromHash(
  hash: string,
): Promise<Omit<SerializedDocument, "lastSaved"> | null> {
  const match = /^#doc=([A-Za-z0-9_-]+)$/.exec(hash);
  if (!match) return null;
  try {
    const bytes = decodeBase64Url(match[1]);
    const stream = new Blob([bytes])
      .stream()
      .pipeThrough(new DecompressionStream("gzip"));
    const document = await new Response(stream).json();
    if (typeof document?.source !== "string" || !document.editorState?.root)
      return null;
    return document;
  } catch {
    return null;
  }
}
