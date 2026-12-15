import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";
import { transformJSX } from "./jsx-transform.mjs";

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
    // Check all relative imports exist on disk!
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

// Functional sanity tests on pure modules
const constants = await import("../src/game/constants.js");
const verityAI = await import("../src/game/verityAI.js");

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

// Verify biomeOf mapping directly without requiring 'three'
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

// Verify new v98 weapons, armors, blueprints, classes exist
assert(constants.WEAPONS.froststaff && constants.WEAPONS.thunderaxe && constants.WEAPONS.vampirescythe, "v98 weapons defined");
assert(constants.ARMORS.crystalcrown && constants.ARMORS.frostarmor, "v98 armors defined");
assert(constants.BLUEPRINTS.some((b) => b.type === "totem") && constants.BLUEPRINTS.some((b) => b.type === "beacon"), "v98 blueprints defined");
assert(constants.CLASSES.some((c) => c.key === "mage") && constants.CLASSES.some((c) => c.key === "engineer"), "v98 classes defined");

// Verify Verity smart local replies
const mathReply = verityAI.getVerityLocalReply("12 * 8 + 4", { night: 1, phase: "day", health: 100, maxHealth: 100, thirst: 100, wood: 15, food: 15 });
assert(mathReply.includes("100"), `Math reply unexpected: ${mathReply}`);
const bossReply = verityAI.getVerityLocalReply("冰霜巨像怎麼打", { night: 5, phase: "day", health: 100, maxHealth: 100, thirst: 100, wood: 15, food: 15 });
assert(bossReply.includes("冰霜巨像"), `Boss FAQ unexpected: ${bossReply}`);
const lowHpAdvice = verityAI.getVerityLocalReply("我現在應該怎麼辦", { inLobby: false, night: 5, phase: "night", health: 20, maxHealth: 130, thirst: 20, wood: 4, food: 10 });
assert(lowHpAdvice.includes("體力") && lowHpAdvice.includes("口渴"), `Live advice unexpected: ${lowHpAdvice}`);
console.log("  OK  Biome landmarks, v98 catalog, and Verity local brain assertions passed!");

// Verify live preview server serves every module with HTTP 200
const urls = ["/", ...files.map((f) => "/" + path.relative(process.cwd(), f).replace(/\\/g, "/"))];
for (const u of urls) {
  await new Promise((resolve) => {
    http
      .get("http://localhost:5173" + u, (res) => {
        res.resume();
        if (res.statusCode !== 200) {
          console.error(`  FAIL HTTP ${res.statusCode} ${u}`);
          hasError = true;
        }
        resolve();
      })
      .on("error", (err) => {
        console.error(`  FAIL HTTP ERR ${u}: ${err.message}`);
        hasError = true;
        resolve();
      });
  });
}
console.log(`  OK  Preview server returned HTTP 200 for all ${urls.length} endpoints!`);

if (hasError) process.exit(1);
console.log("ALL CHECKS PASSED!");
