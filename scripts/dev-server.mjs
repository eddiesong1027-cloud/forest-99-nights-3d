import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transformJSX } from "./jsx-transform.mjs";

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
    const relPath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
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

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Forest 99 Nights 3D preview server running at http://localhost:${PORT}`);
});
