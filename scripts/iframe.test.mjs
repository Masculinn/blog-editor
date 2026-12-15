import assert from "node:assert/strict";
import test from "node:test";
import { serialize } from "next-mdx-remote-client/serialize";

delete process.env.NEXT_PUBLIC_DEMO_ORIGIN;
const {
  IFRAME_MARKDOWN,
  parseIframe,
  parseIframeMatch,
  parseFrameInput,
  parseDemoPaste,
  serializeIframe,
} = await import("../src/components/editor/iframe/iframe-data.ts");

test("only standalone Just Codebase URLs auto-embed by default", () => {
  const src = "https://justcodebase.netlify.app/demos/easing?a=1&b=2#start";
  assert.equal(parseDemoPaste(`  ${src}\n`).src, src);
  assert.equal(
    parseDemoPaste("justcodebase.netlify.app").src,
    "https://justcodebase.netlify.app/",
  );
  for (const text of [
    "https://example.com",
    "https://another.netlify.app",
    "https://deploy-preview-7--justcodebase.netlify.app",
    "http://justcodebase.netlify.app",
    "https://justcodebase.netlify.app:8080",
    "https://justcodebase.netlify.app.example.com",
    "https://attacker@justcodebase.netlify.app",
    "/demos/easing",
    "https://demo.netlify.app.example.com",
    "https://evilnetlify.app",
    "https://demo.netlify.app@other.example",
    `See ${src}`,
    `${src}\n${src}`,
  ]) {
    assert.equal(parseDemoPaste(text), null);
  }
});

test("the form expands demo paths and preserves query strings and fragments", () => {
  const path = "/demos/easing?x=3&y=4#example";
  const src = `https://justcodebase.netlify.app${path}`;
  assert.equal(parseFrameInput(path).href, src);
  assert.equal(parseFrameInput(src).href, src);
  assert.equal(
    parseFrameInput("https://example.org/").href,
    "https://example.org/",
  );
  for (const invalid of [
    "//example.com",
    "/\\example.com",
    "/bad path",
    "javascript:alert(1)",
  ]) {
    assert.equal(parseFrameInput(invalid), null);
  }
});

test("configured demo app matches only its exact origin", () => {
  const origin = "https://demos.example.com";
  const src = `${origin}/spring?speed=2#example`;
  assert.equal(parseDemoPaste(src, origin).src, src);
  assert.equal(
    parseDemoPaste("demos.example.com/intro", origin).src,
    `${origin}/intro`,
  );
  for (const other of [
    "http://demos.example.com",
    `${origin}:8080`,
    `${origin}.invalid`,
    "https://another.netlify.app",
  ]) {
    assert.equal(parseDemoPaste(other, origin), null);
  }
});

test("manual embeds accept HTTP(S) sites and limit their dimensions", () => {
  const src = "http://localhost:3000/demo";
  assert.deepEqual(parseIframe({ src }), { src, width: 100, height: 420 });
  assert.deepEqual(parseIframe({ src, width: "500", height: "1" }), {
    src,
    width: 100,
    height: 160,
  });
  for (const value of [
    "javascript:alert(1)",
    "data:text/html,test",
    "//example.com",
    "https://user:pass@example.org",
    "https://",
    null,
  ]) {
    assert.equal(parseIframe({ src: value }), null);
  }
});

test("resized embeds survive JSON, Markdown and MDX with their exact URLs", async () => {
  const frame = {
    src: "https://example.org/demo?x=1&y=%22a%22&literal=&amp;#section",
    width: 78,
    height: 510,
  };
  const source = serializeIframe(frame);
  const match = source.match(IFRAME_MARKDOWN);
  assert.ok(match);
  assert.deepEqual(parseIframeMatch(match), frame);
  assert.deepEqual(parseIframe(JSON.parse(JSON.stringify(frame))), frame);
  const result = await serialize({ source });
  assert.ifError(result.error);
  assert.ok(result.compiledSource.includes(JSON.stringify(frame.src)));
});

test("demo titles stay inside one MDX attribute and survive import", async () => {
  const frame = {
    src: "https://demo.netlify.app/spring",
    width: 100,
    height: 420,
    title: 'Compare "spring" & "linear" <motion> {1}',
  };
  const source = serializeIframe(frame);
  assert.ok(
    source.includes(
      "&quot;spring&quot; &amp; &quot;linear&quot; &lt;motion&gt;",
    ),
  );
  const match = source.match(IFRAME_MARKDOWN);
  assert.ok(match);
  assert.deepEqual(parseIframeMatch(match), frame);
  const result = await serialize({ source });
  assert.ifError(result.error);
  assert.ok(result.compiledSource.includes(JSON.stringify(frame.title)));
  assert.equal(parseIframe({ ...frame, title: "  " }).title, undefined);
});
