import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";

// Load the actual icon registry with burakdev's own TS loader and path aliases.
const tags = JSON.parse(
  execFileSync(
    process.execPath,
    [
      "--import",
      "tsx",
      "--input-type=module",
      "--eval",
      'import { iconsMap } from "./src/lib/getIcon.ts"; console.log(JSON.stringify(Object.keys(iconsMap).sort()))',
    ],
    { cwd: new URL("../../burakdev/", import.meta.url), encoding: "utf8" },
  ),
);
if (!tags.length) throw new Error("The blog icon registry is empty.");
await writeFile(
  new URL("../src/constants/tech-tags.json", import.meta.url),
  `${JSON.stringify(tags, null, 2)}\n`,
);
console.log(`Synced ${tags.length} tech tags from burakdev.`);
