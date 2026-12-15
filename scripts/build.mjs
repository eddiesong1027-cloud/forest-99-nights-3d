import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildBundle, escapeInlineScript } from "./bundler.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");

const FORBIDDEN_HOSTS = [
  "cdn.jsdelivr.net",
  "unpkg.com",
  "cdnjs.cloudflare.com",
  "esm.sh",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
];

const htmlTpl = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const bundle = buildBundle(ROOT);
const inlineTag = `<script>\n${escapeInlineScript(bundle)}\n</script>`;
const finalHtml = htmlTpl.replace("<!--INLINE_APP_BUNDLE-->", () => inlineTag);

for (const host of FORBIDDEN_HOSTS) {
  if (finalHtml.includes(host)) {
    throw new Error(`Build output contains forbidden external host: ${host}`);
  }
}

fs.mkdirSync(DIST_DIR, { recursive: true });
const outFile = path.join(DIST_DIR, "index.html");
fs.writeFileSync(outFile, finalHtml, "utf8");
fs.writeFileSync(path.join(DIST_DIR, ".nojekyll"), "", "utf8");

console.log(`Built self-contained static publish bundle:`);
console.log(`  ${outFile} (${finalHtml.length} bytes, zero external CDNs)`);
