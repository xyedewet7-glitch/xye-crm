// Copies the latest Lead finder and Marketing desk pages into public/tools, ready to run inside the CRM.
// Usage: node scripts/sync-tools.mjs <lead-finder.html> <marketing-desk.html>
import { readFileSync, writeFileSync } from "node:fs";

const FONTS = "https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&family=Sora:wght@600;800&display=swap";
const [lead, desk] = process.argv.slice(2);
for (const [from, name] of [[lead, "lead-finder"], [desk, "marketing-desk"]]) {
  let s = readFileSync(from, "utf8");
  if (s.split("</head>").length !== 2) throw new Error(`${name}: expected one </head>`);
  s = s
    .replace(/<meta name="claude:search"[^>]*>\n?/, "")
    .replace(/<script type="module">const h=self\.claude\?\.hot[\s\S]*?<\/script>\n*/, "")
    .replaceAll("/_blob/", "/api/tools/files/")
    .replace("</head>", `<link rel="stylesheet" href="${FONTS}"><link rel="stylesheet" href="/tools/crm.css">\n<script src="/tools/shim.js"></script></head>`);
  writeFileSync(new URL(`../public/tools/${name}.html`, import.meta.url), s);
  console.log(name, s.length);
}
