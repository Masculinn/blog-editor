import keywords from "../../constants/tech-tags.json" with { type: "json" };

export function parseTags(value: string) {
  const tags = new Map<string, string>();
  for (const part of value.split(",")) {
    const tag = part.trim();
    const key = tag.toLowerCase();
    if (tag && !tags.has(key)) tags.set(key, tag);
  }
  return tags.size ? [...tags.values()] : null;
}

function searchKey(value: string) {
  return value.toLowerCase().replace(/[.\s_-]/g, "");
}

export function tagCompletion(value: string, caret: number) {
  const parts = value.split(",");
  const index = value.slice(0, caret).split(",").length - 1;
  const query = searchKey(parts[index]);
  const used = new Set(
    parts.filter((_, position) => position !== index).map(searchKey),
  );
  const matches = keywords.filter(
    (tag) => !used.has(tag) && tag.includes(query),
  );

  return {
    matches,
    select(tag: string) {
      const next = parts.with(index, tag);
      if (index === parts.length - 1) next.push("");
      return next.map((part) => part.trim()).join(", ");
    },
  };
}
