import { readFile } from "node:fs/promises";

// The shared Dependabot generator writes JSON. Oxfmt treats the .yml extension as YAML.
const path = ".github/dependabot.yml";
const source = await readFile(path, "utf8");
if (source !== `${JSON.stringify(JSON.parse(source), null, 2)}\n`) {
  throw new Error(`${path} must use two-space JSON formatting with one final newline.`);
}
