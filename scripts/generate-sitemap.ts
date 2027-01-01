import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { formatLocalDateStamp } from "./cvAssetDates";
import { CV_ASSETS } from "../src/generated/cv-assets";
import { SITE_URL } from "../src/lib/site-config";

const root = path.resolve(import.meta.dirname, "..");

function git(...args: Array<string>) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

const urls = [
  {
    files: [
      "src/content/content.ts",
      "src/app/HomePage.tsx",
      "src/components/Header.tsx",
      "src/components/HeroSection.tsx",
      "src/components/AboutSection.tsx",
      "src/components/ExperienceSection.tsx",
      "src/components/ProjectsSection.tsx",
      "src/components/SkillsSection.tsx",
      "src/components/ContactSection.tsx",
      "src/components/Footer.tsx",
    ],
    priority: 1.0,
    url: "/en",
  },
  {
    files: [
      "src/content/content.ts",
      "src/app/HomePage.tsx",
      "src/components/Header.tsx",
      "src/components/HeroSection.tsx",
      "src/components/AboutSection.tsx",
      "src/components/ExperienceSection.tsx",
      "src/components/ProjectsSection.tsx",
      "src/components/SkillsSection.tsx",
      "src/components/ContactSection.tsx",
      "src/components/Footer.tsx",
    ],
    priority: 1.0,
    url: "/de",
  },
  {
    files: [
      "src/content/content.ts",
      "scripts/site-routes.ts",
      "src/app/cv/CvPageClient.tsx",
      "scripts/cv/CVDocument.tsx",
      "scripts/cv/CVDocumentDocx.tsx",
    ],
    priority: 0.8,
    url: "/en/cv",
  },
  {
    files: [
      "src/content/content.ts",
      "scripts/site-routes.ts",
      "src/app/cv/CvPageClient.tsx",
      "scripts/cv/CVDocument.tsx",
      "scripts/cv/CVDocumentDocx.tsx",
    ],
    priority: 0.8,
    url: "/de/cv",
  },
  {
    files: [`public${CV_ASSETS.de.pdf}`],
    priority: 0.7,
    url: CV_ASSETS.de.pdf,
  },
  {
    files: [`public${CV_ASSETS.en.pdf}`],
    priority: 0.7,
    url: CV_ASSETS.en.pdf,
  },
  {
    files: [`public${CV_ASSETS.de.docx}`],
    priority: 0.7,
    url: CV_ASSETS.de.docx,
  },
  {
    files: [`public${CV_ASSETS.en.docx}`],
    priority: 0.7,
    url: CV_ASSETS.en.docx,
  },
  {
    files: [
      "src/content/content.ts",
      "scripts/site-routes.ts",
      "src/app/imprint/ImprintPageClient.tsx",
      "src/components/Header.tsx",
      "src/components/Footer.tsx",
    ],
    priority: 0.5,
    url: "/en/imprint",
  },
  {
    files: [
      "src/content/content.ts",
      "scripts/site-routes.ts",
      "src/app/imprint/ImprintPageClient.tsx",
      "src/components/Header.tsx",
      "src/components/Footer.tsx",
    ],
    priority: 0.5,
    url: "/de/imprint",
  },
  {
    files: [
      "src/content/content.ts",
      "scripts/site-routes.ts",
      "src/app/privacy/PrivacyPageClient.tsx",
      "src/components/Header.tsx",
      "src/components/Footer.tsx",
    ],
    priority: 0.5,
    url: "/en/privacy",
  },
  {
    files: [
      "src/content/content.ts",
      "scripts/site-routes.ts",
      "src/app/privacy/PrivacyPageClient.tsx",
      "src/components/Header.tsx",
      "src/components/Footer.tsx",
    ],
    priority: 0.5,
    url: "/de/privacy",
  },
  {
    files: [
      "scripts/site-routes.ts",
      "src/app/sitemap/SitemapPageClient.tsx",
      "src/app/HomePage.tsx",
      "src/components/Header.tsx",
      "src/components/Footer.tsx",
      "src/content/content.ts",
    ],
    priority: 0.3,
    url: "/sitemap.xml",
  },
  {
    files: [
      "scripts/site-routes.ts",
      "src/app/sitemap/SitemapPageClient.tsx",
      "src/components/Header.tsx",
      "src/components/Footer.tsx",
      "src/content/content.ts",
    ],
    priority: 0.3,
    url: "/en/sitemap",
  },
  {
    files: [
      "scripts/site-routes.ts",
      "src/app/sitemap/SitemapPageClient.tsx",
      "src/components/Header.tsx",
      "src/components/Footer.tsx",
      "src/content/content.ts",
    ],
    priority: 0.3,
    url: "/de/sitemap",
  },
  {
    files: ["src/content/content.ts"],
    priority: 0.3,
    url: "/llms.txt",
  },
];

function getLastModified(files: Array<string>) {
  const hasUncommittedChanges = git("status", "--porcelain", "--", ...files) !== "";
  const commitDate = hasUncommittedChanges ? "" : git("log", "-1", "--format=%cs", "--", ...files);
  return commitDate || formatLocalDateStamp(new Date());
}

function buildSitemap() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    ({ files, priority, url }) => `
  <url>
    <loc>${SITE_URL}${url}</loc>
    <lastmod>${getLastModified(files)}</lastmod>
    <priority>${priority}</priority>
  </url>
`,
  )
  .join("")}
</urlset>`;
}

// Hosted builds use shallow clones without the history needed for these dates,
// so they publish the committed sitemap.
if (process.env.VERCEL || process.env.CI || git("rev-parse", "--is-shallow-repository") === "true") {
  console.log("Keeping the committed sitemap.xml: full Git history is unavailable.");
} else {
  await writeFile(path.join(root, "public/sitemap.xml"), buildSitemap());
  console.log("sitemap.xml generated!");
}
