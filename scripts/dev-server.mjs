import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transformJSX } from "./jsx-transform.mjs";
import { buildBundle, escapeInlineScript } from "./bundler.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT || 5173);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".jsx": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

const cache = new Map();
let bundleCache = null;

function collectCacheFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectCacheFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function getBundleCacheKey() {
  const files = [
    path.join(ROOT, "index.html"),
    path.join(ROOT, "scripts", "bundler.mjs"),
    path.join(ROOT, "scripts", "jsx-transform.mjs"),
    ...collectCacheFiles(path.join(ROOT, "src")),
  ];
  return files
    .map((filePath) => {
      const rel = path.relative(ROOT, filePath);
      const stat = fs.statSync(filePath);
      return `${rel}:${stat.mtimeMs}`;
    })
    .join("|");
}

function getCachedBundle() {
  const key = getBundleCacheKey();
  if (bundleCache && bundleCache.key === key) {
    return bundleCache;
  }
  const htmlTpl = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const bundle = buildBundle(ROOT);
  const inlineTag = `<script>\n${escapeInlineScript(bundle)}\n</script>`;
  const html = htmlTpl.replace("<!--INLINE_APP_BUNDLE-->", () => inlineTag);
  bundleCache = { key, bundle, html };
  return bundleCache;
}

function compileJsxFile(filePath) {
  const stat = fs.statSync(filePath);
  const cached = cache.get(filePath);
  if (cached && cached.mtimeMs === stat.mtimeMs) {
    return cached.code;
  }
  const src = fs.readFileSync(filePath, "utf8");
  const code = transformJSX(src, filePath);
  cache.set(filePath, { mtimeMs: stat.mtimeMs, code });
  return code;
}

const server = http.createServer((req, res) => {
  try {
    const urlPath = (req.url || "/").split("?")[0];
    if (urlPath === "/favicon.ico") {
      res.writeHead(204);
      res.end();
      return;
    }

    if (urlPath === "/" || urlPath === "/index.html") {
      const { html } = getCachedBundle();
      console.log(`[200] ${urlPath} (inline bundle, ${html.length} bytes)`);
      res.writeHead(200, { "Content-Type": MIME[".html"], "Cache-Control": "no-store" });
      res.end(html);
      return;
    }

    if (urlPath === "/app.bundle.js") {
      const { bundle } = getCachedBundle();
      console.log(`[200] /app.bundle.js (${bundle.length} bytes)`);
      res.writeHead(200, { "Content-Type": MIME[".js"], "Cache-Control": "no-store" });
      res.end(bundle);
      return;
    }

    const relPath = urlPath.replace(/^\/+/, "");
    const safePath = path.resolve(ROOT, relPath);

    if (!safePath.startsWith(ROOT)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    if (!fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const ext = path.extname(safePath);
    const mime = MIME[ext] || "application/octet-stream";

    if (ext === ".jsx") {
      const code = compileJsxFile(safePath);
      console.log(`[200] ${urlPath} (compiled JSX, ${code.length} bytes)`);
      res.writeHead(200, { "Content-Type": mime, "Cache-Control": "no-store" });
      res.end(code);
      return;
    }

    const data = fs.readFileSync(safePath);
    console.log(`[200] ${urlPath} (${data.length} bytes)`);
    res.writeHead(200, { "Content-Type": mime, "Cache-Control": "no-store" });
    res.end(data);
  } catch (err) {
    console.error("Server error:", err);
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`Server Error: ${err.message}\n${err.stack || ""}`);
  }
});

const prewarmStart = Date.now();
getCachedBundle();
console.log(`Pre-warmed inline bundle cache in ${Date.now() - prewarmStart}ms`);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Forest 99 Nights 3D preview server running at http://localhost:${PORT}`);
});
