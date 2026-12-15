import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import vm from "node:vm";
import { createRequire } from "node:module";
import { transformJSX } from "./jsx-transform.mjs";
import { buildBundle } from "./bundler.mjs";

const require = createRequire(import.meta.url);
const babel = require("/opt/nvm/versions/node/v22.23.5/lib/node_modules/jest/node_modules/@babel/core");

const SRC_DIR = path.resolve("src");

function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, out);
    else if (/\.(js|jsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const files = collectFiles(SRC_DIR).sort();
let hasError = false;

console.log(`Checking ${files.length} source modules...`);
for (const file of files) {
  const rel = path.relative(process.cwd(), file);
  const src = fs.readFileSync(file, "utf8");
  try {
    const code = file.endsWith(".jsx") ? transformJSX(src, file) : src;
    const ast = babel.parseSync(code, {
      filename: file.replace(/\.jsx$/, ".js"),
      sourceType: "module",
      configFile: false,
      babelrc: false,
    });
    for (const node of ast.program.body) {
      if (node.type === "ImportDeclaration" && node.source.value.startsWith(".")) {
        const target = path.resolve(path.dirname(file), node.source.value);
        if (!fs.existsSync(target)) {
          throw new Error(`Missing relative import "${node.source.value}" -> ${target}`);
        }
      }
    }
    console.log(`  OK  ${rel} (${code.length} bytes)`);
  } catch (err) {
    console.error(`  FAIL ${rel}:`, err.message);
    hasError = true;
  }
}

// Regression check: ensure nested JSX children are NOT dropped by transpiler
const statBarOut = transformJSX(fs.readFileSync(path.resolve("src/game/components/StatBar.jsx"), "utf8"), "StatBar.jsx");
if (!statBarOut.includes("stat-icon") || !statBarOut.includes("stat-track") || !statBarOut.includes("stat-fill") || !statBarOut.includes("stat-value")) {
  throw new Error("JSX transform dropped nested children in StatBar.jsx!");
}

// Single-file bundle validation + Node VM runtime boot check
const bundle = buildBundle(process.cwd());
babel.parseSync(bundle, {
  filename: "app.bundle.js",
  sourceType: "script",
  configFile: false,
  babelrc: false,
});
console.log(`  OK  Built and parsed single-file script bundle (${bundle.length} bytes)`);

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

let renderedEl = null;
const mockReact = {
  Fragment: Symbol("Fragment"),
  createElement(type, props, ...children) {
    return { type, props: props || {}, children };
  },
  useState(init) {
    return [typeof init === "function" ? init() : init, () => {}];
  },
  useRef(init) {
    return { current: init };
  },
  useEffect() {},
};
const mockReactDOM = {
  createRoot(container) {
    assert(container && container.id === "root", "Expected #root mount node");
    return {
      render(el) {
        renderedEl = el;
      },
    };
  },
};
const sandbox = {
  console,
  Math,
  Date,
  Promise,
  Set,
  Map,
  Symbol,
  Object,
  Array,
  String,
  Number,
  Boolean,
  RegExp,
  Error,
  TypeError,
  JSON,
  navigator: { maxTouchPoints: 0 },
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  document: { getElementById: (id) => ({ id }) },
  setTimeout,
  clearTimeout,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.self = sandbox;

vm.runInNewContext(bundle, sandbox);
assert(typeof sandbox.__BOOT_FOREST_99__ === "function", "window.__BOOT_FOREST_99__ missing");
sandbox.__BOOT_FOREST_99__({ React: mockReact, ReactDOM: mockReactDOM, THREE: {} });
assert(renderedEl && typeof renderedEl.type === "function", "Root component failed to mount in VM");

function collectTextFromVNode(node, depth = 0, out = []) {
  if (node == null || typeof node === "boolean" || depth > 10) return out;
  if (typeof node === "string" || typeof node === "number") {
    out.push(String(node));
    return out;
  }
  if (Array.isArray(node)) {
    node.forEach((n) => collectTextFromVNode(n, depth + 1, out));
    return out;
  }
  if (typeof node === "object" && node.type) {
    if (typeof node.type === "function") {
      const next = node.type({ ...node.props, children: node.children });
      collectTextFromVNode(next, depth + 1, out);
    } else if (node.children) {
      collectTextFromVNode(node.children, depth + 1, out);
    }
  }
  return out;
}

const titleTexts = collectTextFromVNode(renderedEl).join(" ");
assert(titleTexts.includes("森林 99 夜"), `Title screen did not render expected heading: ${titleTexts.slice(0, 120)}`);
console.log("  OK  Node VM boot + TitleScreen render check passed!");

// Functional sanity tests on pure modules
const constants = await import("../src/game/constants.js");
const verityAI = await import("../src/game/verityAI.js");

const biomeOfLocal = (x, z) => {
  const r = Math.hypot(x, z);
  if (r < constants.CLEARING_BIOME_R) return "clearing";
  const ang = (Math.atan2(x, -z) * 180) / Math.PI;
  if (ang > -45 && ang <= 45) return "cold";
  if (ang > 45 && ang <= 135) return "volcanic";
  if (ang > -110 && ang <= -45) return "cult";
  if (ang > -155 && ang <= -110) return "mystic";
  return "desert";
};

assert(biomeOfLocal(0, 0) === "clearing", "Campfire in clearing");
assert(biomeOfLocal(constants.CHURCH_POS.x, constants.CHURCH_POS.z) === "cold", "Church in cold biome");
assert(biomeOfLocal(constants.HUT_POS.x, constants.HUT_POS.z) === "volcanic", "Hut in volcanic biome");
assert(biomeOfLocal(constants.HELL_PORTAL_POS.x, constants.HELL_PORTAL_POS.z) === "volcanic", "Hell portal in volcanic");
assert(biomeOfLocal(constants.COLOSSEUM_POS.x, constants.COLOSSEUM_POS.z) === "desert", "Colosseum in desert");
assert(biomeOfLocal(constants.MERCHANT_POS.x, constants.MERCHANT_POS.z) === "desert", "Merchant in desert");
assert(biomeOfLocal(constants.CAVE_POS.x, constants.CAVE_POS.z) === "cult", "Cave in cult biome");
assert(biomeOfLocal(constants.MYSTIC_ALTAR_POS.x, constants.MYSTIC_ALTAR_POS.z) === "mystic", "Mystic Altar in mystic grove");

assert(constants.WEAPONS.froststaff && constants.WEAPONS.thunderaxe && constants.WEAPONS.vampirescythe, "v98 weapons defined");
assert(constants.ARMORS.crystalcrown && constants.ARMORS.frostarmor, "v98 armors defined");
assert(constants.BLUEPRINTS.some((b) => b.type === "totem") && constants.BLUEPRINTS.some((b) => b.type === "beacon"), "v98 blueprints defined");
assert(constants.CLASSES.some((c) => c.key === "mage") && constants.CLASSES.some((c) => c.key === "engineer"), "v98 classes defined");

const mathReply = verityAI.getVerityLocalReply("12 * 8 + 4", { night: 1, phase: "day", health: 100, maxHealth: 100, thirst: 100, wood: 15, food: 15 });
assert(mathReply.includes("100"), `Math reply unexpected: ${mathReply}`);
const bossReply = verityAI.getVerityLocalReply("冰霜巨像怎麼打", { night: 5, phase: "day", health: 100, maxHealth: 100, thirst: 100, wood: 15, food: 15 });
assert(bossReply.includes("冰霜巨像"), `Boss FAQ unexpected: ${bossReply}`);
const lowHpAdvice = verityAI.getVerityLocalReply("我現在應該怎麼辦", { inLobby: false, night: 5, phase: "night", health: 20, maxHealth: 130, thirst: 20, wood: 4, food: 10 });
assert(lowHpAdvice.includes("體力") && lowHpAdvice.includes("口渴"), `Live advice unexpected: ${lowHpAdvice}`);
console.log("  OK  Biome landmarks, v98 catalog, and Verity local brain assertions passed!");

function fetchText(urlPath) {
  return new Promise((resolve, reject) => {
    http
      .get("http://localhost:5173" + urlPath, (res) => {
        let body = "";
        res.on("data", (c) => (body += c));
        res.on("end", () => resolve({ status: res.statusCode, body }));
      })
      .on("error", reject);
  });
}

// Verify live preview server serves inline-bundled HTML, /app.bundle.js, and all module endpoints
const indexRes = await fetchText("/");
assert(indexRes.status === 200, `GET / returned ${indexRes.status}`);
assert(indexRes.body.includes("window.__BOOT_FOREST_99__"), "GET / missing inline bundle");
assert(!indexRes.body.includes('import("/src/main.jsx")'), "GET / still references dynamic import /src/main.jsx");
assert(indexRes.body.length > 250000, `GET / unexpectedly small: ${indexRes.body.length} bytes`);

const bundleRes = await fetchText("/app.bundle.js");
assert(bundleRes.status === 200 && bundleRes.body.includes("__BOOT_FOREST_99__"), "/app.bundle.js check failed");

const urls = [...files.map((f) => "/" + path.relative(process.cwd(), f).replace(/\\/g, "/"))];
for (const u of urls) {
  const r = await fetchText(u);
  if (r.status !== 200) {
    console.error(`  FAIL HTTP ${r.status} ${u}`);
    hasError = true;
  }
}
console.log(`  OK  Preview server returned HTTP 200 with inline bundle (${indexRes.body.length} bytes) & ${urls.length} source endpoints!`);

if (hasError) process.exit(1);
console.log("ALL CHECKS PASSED!");
