import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import { siteContent } from "@/content/content";
import type { GitWrappedTheme } from "@/content/content";

// The card is served from this site so visitors never request git-wrapped.com directly.
// The scheduled refresh-git-wrapped workflow runs this and commits changed snapshots.
const THEME_IDS: Record<GitWrappedTheme, string> = { dark: "0", light: "1" };
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const root = resolve(import.meta.dir, "..");
const { images, username } = siteContent.gitWrapped;

async function readExisting(path: string) {
  try {
    return await readFile(path);
  } catch {
    return undefined;
  }
}

async function fetchCard(theme: GitWrappedTheme) {
  const url = new URL("https://git-wrapped.com/api/github/wrapped-card");
  url.searchParams.set("username", username);
  url.searchParams.set("theme", THEME_IDS[theme]);

  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status} ${response.statusText}`);
  }

  const body = Buffer.from(await response.arrayBuffer());
  if (!body.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    throw new Error(`${url} did not return a PNG image`);
  }

  return body;
}

let failed = false;

for (const theme of Object.keys(THEME_IDS) as Array<GitWrappedTheme>) {
  const target = resolve(root, "public", images[theme].replace(/^\//, ""));
  const existing = await readExisting(target);

  try {
    const card = await fetchCard(theme);
    if (existing?.equals(card)) {
      continue;
    }

    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, card);
    console.log(`Updated ${images[theme]}`);
  } catch (error) {
    if (!existing) {
      console.error(`Cannot create ${images[theme]}:`, error);
      failed = true;
      continue;
    }

    // Keep the committed snapshot when the service is unreachable.
    console.warn(`Keeping existing ${images[theme]}:`, error);
  }
}

if (failed) {
  process.exit(1);
}
