import assert from "node:assert/strict";
import test from "node:test";
import { $createCodeNode, CodeNode } from "@lexical/code";
import { serializedDocumentFromEditorState } from "@lexical/file";
import {
  $convertFromMarkdownString,
  $convertToMarkdownString,
  BOLD_STAR,
  CODE,
  LINK,
  QUOTE,
} from "@lexical/markdown";
import { LinkNode } from "@lexical/link";
import { $isQuoteNode, QuoteNode } from "@lexical/rich-text";
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getState,
  $setState,
  createEditor,
} from "lexical";
import {
  DEFAULT_CHART_PAYLOAD,
  parseChart,
} from "../src/components/editor/chart/chart-types.ts";
import { contentsFromMarkdown } from "../src/components/editor/contents/contents-headings.ts";
import { contentsDataSchema } from "../src/components/editor/contents/contents-types.ts";
import {
  $formatQuote,
  ALERT_QUOTE,
  quoteVariant,
} from "../src/components/editor/quote/quote.ts";
import remarkAttrsBrackets from "../src/components/mdx/plugins/remark-attrs-plugin.ts";
import remarkParse from "remark-parse";
import { unified } from "unified";
import {
  $getMarkdownSource,
  markdownMode,
} from "../src/components/editor/markdown-mode.ts";
import { createDocumentStore } from "../src/store/document.ts";
import { docFromHash, docToHash } from "../src/lib/serialization.ts";
import { parseTags, tagCompletion } from "../src/features/tools/tech-tags.ts";

const quoteTransformers = [ALERT_QUOTE, QUOTE, BOLD_STAR, LINK, CODE];

function documentWithQuotes(markdown) {
  const editor = createEditor({ nodes: [QuoteNode, LinkNode, CodeNode] });
  editor.update(
    () =>
      $convertFromMarkdownString(markdown, quoteTransformers, undefined, true),
    { discrete: true },
  );
  return editor;
}

function $quoteMarkdown() {
  return $convertToMarkdownString(quoteTransformers, undefined, true);
}

test("alert quotes preserve content and type across Markdown, JSON and preview", () => {
  const variants = ["info", "success", "warning", "error"];
  const source = variants
    .map((type) => `> [id='${type}'] **Read** [this](/about)\n> Next line`)
    .join("\n\n");
  const editor = documentWithQuotes(source);
  const restored = editor.parseEditorState(editor.getEditorState().toJSON());
  const markdown = restored.read(() => {
    const quotes = $getRoot().getChildren().filter($isQuoteNode);
    assert.deepEqual(
      quotes.map((node) => $getState(node, quoteVariant)),
      variants,
    );
    for (const quote of quotes) {
      assert.equal(quote.getTextContent(), "Read this\nNext line");
      assert.equal(quote.getFirstChild().hasFormat("bold"), true);
    }
    return $quoteMarkdown();
  });
  assert.equal(markdown, source);
  const preview = unified().use(remarkParse).use(remarkAttrsBrackets);
  const tree = preview.runSync(preview.parse(markdown));
  assert.deepEqual(
    tree.children.map((node) => node.data.hProperties.id),
    variants,
  );
});

test("the toolbar can start an empty document with a typed quote", () => {
  const editor = createEditor({ nodes: [QuoteNode] });
  editor.update(
    () => {
      $formatQuote("info");
      const quote = $getRoot().getFirstChild();
      assert.ok($isQuoteNode(quote));
      quote.append($createTextNode("First block"));
    },
    { discrete: true },
  );
  assert.equal(
    editor.getEditorState().read($quoteMarkdown),
    "> [id='info'] First block",
  );
});

test("quote formatting retains text and keeps adjacent alerts and body separate", () => {
  const editor = documentWithQuotes("First\nSecond\nBody");
  editor.update(
    () => {
      $getRoot().getFirstChild().selectStart();
      $formatQuote("info");
      $getRoot().getChildAtIndex(1).selectStart();
      $formatQuote("error");
      $formatQuote("warning");
    },
    { discrete: true },
  );
  const output = editor.getEditorState().read($quoteMarkdown);
  assert.equal(
    output,
    "> [id='info'] First\n\n> [id='warning'] Second\n\nBody",
  );
  assert.equal(
    documentWithQuotes(output).getEditorState().read($quoteMarkdown),
    output,
  );
});

test("plain quotes, unknown IDs, code and unquoted text keep their literal markers", () => {
  const source = [
    "> Ordinary quote",
    "",
    "> [id='custom'] Example",
    "",
    "[id='error'] Paragraph",
    "",
    "```markdown",
    "> [id='info'] Example",
    "```",
  ].join("\n");
  const editor = documentWithQuotes(source);
  assert.equal(editor.getEditorState().read($quoteMarkdown), source);
  const quoted = documentWithQuotes('> [id="success"] Done');
  assert.equal(
    quoted.getEditorState().read($quoteMarkdown),
    "> [id='success'] Done",
  );
  quoted.update(
    () => {
      $getRoot().getFirstChild().selectStart();
      $formatQuote(null);
    },
    { discrete: true },
  );
  assert.equal(quoted.getEditorState().read($quoteMarkdown), "> Done");
});

test("contents follow heading order and group skipped levels under their section", () => {
  const markdown = [
    "### Opening",
    "##### Detail",
    "#### Another detail",
    "## Next",
    "###### Deep",
    "## Last",
    "# Appendix",
    "## Notes",
  ].join("\n");
  const data = contentsDataSchema.parse(contentsFromMarkdown(markdown));
  assert.deepEqual(
    data.sections.map(({ label, children }) => [
      label,
      children.map((child) => child.label),
    ]),
    [
      ["Opening", ["Detail", "Another detail"]],
      ["Next", ["Deep"]],
      ["Last", []],
      ["Appendix", ["Notes"]],
    ],
  );
});

test("contents use preview anchors and ignore fenced examples and existing lists", () => {
  const markdown = [
    "<Contents>",
    "",
    "1. [Old](#old)",
    "",
    "</Contents>",
    "",
    "## **Hello** [world](https://example.org)!",
    "```md",
    "## Hello world",
    "```",
    "~~~",
    "# Example",
    "~~~",
    "## Hello `world`",
    "## [id=custom] My heading",
    "## Zażółć gęślą",
    "",
    "Conclusion",
    "---",
  ].join("\n");
  const data = contentsDataSchema.parse(contentsFromMarkdown(markdown));
  assert.deepEqual(
    data.sections.map(({ label, href }) => [label, href]),
    [
      ["Hello world!", "#hello-world"],
      ["Hello world", "#hello-world-1"],
      ["My heading", "#custom"],
      ["Zażółć gęślą", "#zażółć-gęślą"],
      ["Conclusion", "#conclusion"],
    ],
  );
});

test("each insertion starts fresh and leaves a blank row without usable headings", () => {
  const first = contentsFromMarkdown("## A");
  first.sections[0].label = "Custom";
  const second = contentsFromMarkdown("## A\n## B");
  assert.equal(first.sections[0].label, "Custom");
  assert.deepEqual(
    second.sections.map((item) => item.href),
    ["#a", "#b"],
  );
  const { sections } = contentsFromMarkdown("Body\n\n##\n\n`# Example`");
  assert.equal(sections.length, 1);
  assert.equal(sections[0].label, "");
  assert.equal(sections[0].href, "");
});

test("tech suggestions use blog spellings and omit previously selected tags", () => {
  const complete = (text) => tagCompletion(text, text.length);
  assert.deepEqual(complete("Next.js").matches, ["nextjs"]);
  assert.deepEqual(complete("React, rea").matches, ["reactquery"]);
  assert.deepEqual(complete("React Query").matches, ["reactquery"]);
  const next = complete("react, ty").select("typescript");
  assert.equal(next, "react, typescript, ");
  assert.deepEqual(parseTags(next), ["react", "typescript"]);
});

test("completing a middle tag keeps custom tags and prevents duplicates", () => {
  const completion = tagCompletion("UX, ta, css", 6);
  assert.deepEqual(completion.matches, ["tailwindcss"]);
  assert.equal(completion.select("tailwindcss"), "UX, tailwindcss, css");
  assert.deepEqual(parseTags(" UX, ux, react, React, "), ["UX", "react"]);
  assert.equal(parseTags(" , "), null);
});

function documentWithCode(source, raw) {
  const editor = createEditor({ nodes: [CodeNode] });
  editor.update(
    () => {
      const code = $createCodeNode("markdown");
      if (raw) $setState(code, markdownMode, true);
      $getRoot().append(code.append($createTextNode(source)));
    },
    { discrete: true },
  );
  return editor;
}

test("a fenced Markdown example is distinct from the source editor", () => {
  const editor = documentWithCode("# Example", false);
  assert.equal(editor.getEditorState().read($getMarkdownSource), null);
  editor.update(
    () => {
      $getRoot().append(
        $createParagraphNode().append($createTextNode("Article body")),
      );
    },
    { discrete: true },
  );
  assert.equal(editor.getEditorState().read($getMarkdownSource), null);
});

test("source mode preserves empty text and Unicode across document links", async () => {
  for (const source of ["", "# Zażółć 🌍\n\n**Hello**"]) {
    const editor = documentWithCode(source, true);
    const doc = serializedDocumentFromEditorState(editor.getEditorState(), {
      source: "editor",
    });
    const hash = await docToHash(doc);
    assert.match(hash, /^#doc=[a-zA-Z0-9_-]+$/);
    assert.equal(await docToHash({ ...doc, lastSaved: 1 }), hash);
    const restored = await docFromHash(hash);
    assert.equal(restored.source, "editor");
    assert.equal(
      editor.parseEditorState(restored.editorState).read($getMarkdownSource),
      source,
    );
  }
});

test("invalid or truncated document links fail gracefully", async () => {
  for (const hash of [
    "",
    "#section",
    "#doc=",
    "#doc=+?",
    "#doc=YWJj",
    "#doc=H4sI",
  ]) {
    assert.equal(await docFromHash(hash), null);
  }
});

test("incomplete chart input stays editable until it is valid", () => {
  const valid = DEFAULT_CHART_PAYLOAD;
  assert.deepEqual(parseChart(JSON.stringify(valid)), valid);
  assert.equal(parseChart('{"data":'), null);
  assert.equal(parseChart("{}"), null);
  assert.equal(
    parseChart(
      JSON.stringify({ ...valid, data: [{ month: {}, visitors: 1 }] }),
    ),
    null,
  );
});

test("saves reject stale, unchanged and duplicate snapshots and keep newer edits", () => {
  const store = createDocumentStore("original");
  const { publish, setStatus, beginSave, finishSave } = store.getState();
  const original = { hash: "#doc=original", source: "original" };
  const draft = { hash: "#doc=draft", source: "new" };
  const next = { hash: "#doc=next", source: "later" };
  publish(original);
  assert.equal(beginSave(original), false);
  publish(draft);
  setStatus("syncing");
  assert.equal(beginSave(draft), false);
  publish(draft);
  assert.equal(beginSave(original), false);
  assert.equal(beginSave(draft), true);
  assert.equal(beginSave(draft), false);
  publish(next);
  finishSave(draft.source);
  assert.equal(store.getState().snapshot, next);
  assert.equal(store.getState().savedSource, draft.source);
  assert.equal(beginSave(next), true);
  finishSave();
  assert.equal(beginSave(next), true, "failed saves can be retried");
  finishSave(next.source);
  assert.equal(beginSave(next), false);
  assert.equal(createDocumentStore().getState().snapshot, null);
});
