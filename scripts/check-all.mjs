import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import vm from "node:vm";
import { createRequire } from "node:module";
import { transformJSX } from "./jsx-transform.mjs";
import { buildBundle } from "./bundler.mjs";
import { computeNormalMatrix3, RepeatWrapping, TorusGeometry } from "../src/vendor/mini-three.js";
import { Matrix4, Vector3, Euler, Quaternion } from "../src/vendor/three-math.js";

const require = createRequire(import.meta.url);
const babel = require("/opt/nvm/versions/node/v22.23.5/lib/node_modules/jest/node_modules/@babel/core");

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "src");

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`Assertion failed: ${msg}`);
  }
}

function collectFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else if (entry.isFile() && /\.(js|jsx)$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results.sort();
}

console.log("[1/4] Checking all src/*.js and src/*.jsx syntax & JSX transforms...");
const srcFiles = collectFiles(SRC_DIR);
assert(srcFiles.length > 0, "No source files found under src/");
for (const file of srcFiles) {
  const code = fs.readFileSync(file, "utf8");
  const transformed = transformJSX(code, file);
  babel.parseSync(transformed, {
    filename: file,
    sourceType: "module",
    configFile: false,
    babelrc: false,
  });
  console.log(`  OK  ${path.relative(ROOT, file)}`);
}

const miniThreeSrc = fs.readFileSync(path.join(SRC_DIR, "vendor", "mini-three.js"), "utf8");
assert(miniThreeSrc.includes("precision highp float;"), "mini-three.js vertex shaders must use precision highp float");
assert(
  miniThreeSrc.includes("#ifdef GL_FRAGMENT_PRECISION_HIGH"),
  "mini-three.js fragment shaders must guard with #ifdef GL_FRAGMENT_PRECISION_HIGH"
);
console.log("  OK  mini-three.js shader precision guards verified");

console.log("[2/4] Building single-file inline bundle & verifying zero external CDNs...");
const bundle = buildBundle(ROOT);
babel.parseSync(bundle, {
  filename: "app.bundle.js",
  sourceType: "script",
  configFile: false,
  babelrc: false,
});
console.log(`  OK  Built and parsed single-file script bundle (${bundle.length} bytes)`);

const FORBIDDEN_EXTERNAL_HOSTS = [
  "cdn.jsdelivr.net",
  "unpkg.com",
  "cdnjs.cloudflare.com",
  "esm.sh",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
];
for (const host of FORBIDDEN_EXTERNAL_HOSTS) {
  assert(!bundle.includes(host), `Bundle must not reference external host: ${host}`);
}
console.log("  OK  Bundle contains zero external CDN or font URLs");

assert(RepeatWrapping === 1000, `Expected RepeatWrapping === 1000, got ${RepeatWrapping}`);
const halfTorus = new TorusGeometry(1, 0.2, 6, 12, Math.PI);
assert(
  halfTorus && halfTorus.positions && halfTorus.positions.length > 0 && halfTorus.indices && halfTorus.indices.length > 0,
  "TorusGeometry with custom arc failed"
);
console.log("  OK  RepeatWrapping and TorusGeometry custom arc verified");

const distIndexPath = path.join(ROOT, "dist", "index.html");
if (fs.existsSync(distIndexPath)) {
  const distHtml = fs.readFileSync(distIndexPath, "utf8");
  assert(distHtml.length > 300000, `dist/index.html unexpectedly small: ${distHtml.length} bytes`);
  assert(distHtml.includes("window.__BOOT_FOREST_99__"), "dist/index.html missing __BOOT_FOREST_99__");
  for (const host of FORBIDDEN_EXTERNAL_HOSTS) {
    assert(!distHtml.includes(host), `dist/index.html must not reference external host: ${host}`);
  }
  console.log(`  OK  dist/index.html verified (${distHtml.length} bytes, zero external CDNs)`);
} else {
  throw new Error("dist/index.html missing — run npm run build first");
}

const rotY90 = new Matrix4().compose(
  new Vector3(),
  new Quaternion().setFromEuler(new Euler(0, Math.PI / 2, 0)),
  new Vector3(1, 1, 1)
);
const normMat9 = computeNormalMatrix3(rotY90, new Float32Array(9));
const re = rotY90.elements;
const expectedNorm9 = [re[0], re[1], re[2], re[4], re[5], re[6], re[8], re[9], re[10]];
for (let i = 0; i < 9; i++) {
  assert(
    Math.abs(normMat9[i] - expectedNorm9[i]) < 1e-5,
    `90deg Y rotation normal matrix mismatch at [${i}]: got ${normMat9[i]}, expected ${expectedNorm9[i]}`
  );
}
console.log("  OK  computeNormalMatrix3(Ry(90deg)) matches inverse-transpose rotation matrix");

console.log("[3/4] Running bundled mini-react + mini-three Title -> Lobby -> Play WebGL flow in Node VM...");

function createMockWebGL() {
  const gl = {
    ARRAY_BUFFER: 34962,
    ELEMENT_ARRAY_BUFFER: 34963,
    STATIC_DRAW: 35044,
    DYNAMIC_DRAW: 35048,
    FLOAT: 5126,
    UNSIGNED_SHORT: 5123,
    UNSIGNED_INT: 5125,
    UNSIGNED_BYTE: 5121,
    TRIANGLES: 4,
    LINES: 1,
    POINTS: 0,
    DEPTH_TEST: 2929,
    CULL_FACE: 2884,
    BLEND: 3042,
    LEQUAL: 515,
    LESS: 513,
    BACK: 1029,
    FRONT: 1028,
    CCW: 2305,
    SRC_ALPHA: 770,
    ONE_MINUS_SRC_ALPHA: 771,
    SRC_COLOR: 768,
    ONE: 1,
    ZERO: 0,
    COLOR_BUFFER_BIT: 16384,
    DEPTH_BUFFER_BIT: 256,
    VERTEX_SHADER: 35633,
    FRAGMENT_SHADER: 35632,
    COMPILE_STATUS: 35713,
    LINK_STATUS: 35714,
    TEXTURE_2D: 3553,
    TEXTURE0: 33984,
    RGBA: 6408,
    LINEAR: 9729,
    LINEAR_MIPMAP_LINEAR: 9987,
    NEAREST: 9728,
    CLAMP_TO_EDGE: 33071,
    REPEAT: 10497,
    TEXTURE_MAG_FILTER: 10240,
    TEXTURE_MIN_FILTER: 10241,
    TEXTURE_WRAP_S: 10242,
    TEXTURE_WRAP_T: 10243,
    UNPACK_FLIP_Y_WEBGL: 37440,
    drawCalls: 0,
    clearCalls: 0,
    createShader: (type) => ({ type }),
    shaderSource() {},
    compileShader() {},
    getShaderParameter: () => true,
    getShaderInfoLog: () => "",
    deleteShader() {},
    createProgram: () => ({}),
    attachShader() {},
    linkProgram() {},
    getProgramParameter: () => true,
    getProgramInfoLog: () => "",
    deleteProgram() {},
    useProgram() {},
    getAttribLocation: () => 0,
    getUniformLocation: (_p, name) => ({ name }),
    enableVertexAttribArray() {},
    disableVertexAttribArray() {},
    vertexAttribPointer() {},
    createBuffer: () => ({}),
    bindBuffer() {},
    bufferData() {},
    deleteBuffer() {},
    createTexture: () => ({}),
    bindTexture() {},
    pixelStorei() {},
    texImage2D() {},
    texParameteri() {},
    texParameterf() {},
    generateMipmap() {},
    activeTexture() {},
    deleteTexture() {},
    uniform1i() {},
    uniform1iv() {},
    uniform1f() {},
    uniform2f() {},
    uniform2fv() {},
    uniform3f() {},
    uniform4f() {},
    uniform3fv() {},
    uniform4fv() {},
    uniformMatrix2fv() {},
    uniformMatrix3fv() {},
    uniformMatrix4fv() {},
    enable() {},
    disable() {},
    depthFunc() {},
    blendFunc() {},
    blendEquation() {},
    depthMask() {},
    cullFace() {},
    frontFace() {},
    viewport() {},
    scissor() {},
    clearColor() {},
    clear() {
      this.clearCalls++;
    },
    drawArrays() {
      this.drawCalls++;
    },
    drawElements() {
      this.drawCalls++;
    },
    getExtension(name) {
      if (name === "EXT_texture_filter_anisotropic" || name === "WEBKIT_EXT_texture_filter_anisotropic") {
        return { TEXTURE_MAX_ANISOTROPY_EXT: 34046, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 34047 };
      }
      return null;
    },
    getParameter: () => 16,
    getError: () => 0,
  };
  return gl;
}

function createMockDOM() {
  const storage = new Map();
  let lastGL = null;

  function detachFromParent(node) {
    if (!node.parentNode) return;
    const siblings = node.parentNode.children;
    const idx = siblings.indexOf(node);
    if (idx !== -1) siblings.splice(idx, 1);
    node.parentNode = null;
  }

  class MockNode {
    constructor(nodeType, tagName = "") {
      this.nodeType = nodeType;
      this.tagName = tagName.toUpperCase();
      this.nodeName = this.tagName;
      this.children = [];
      this.childNodes = this.children;
      this.parentNode = null;
      this.attributes = {};
      this.style = {};
      this.listeners = {};
      this.dataset = {};
      this.id = "";
      this.className = "";
      this.value = "";
      this.checked = false;
      this.disabled = false;
      this.clientWidth = 1280;
      this.clientHeight = 720;
      this.offsetWidth = 1280;
      this.offsetHeight = 720;
      this._text = "";
    }

    get nextSibling() {
      if (!this.parentNode) return null;
      const arr = this.parentNode.children;
      const idx = arr.indexOf(this);
      return idx !== -1 && idx + 1 < arr.length ? arr[idx + 1] : null;
    }

    get firstChild() {
      return this.children[0] || null;
    }

    get lastChild() {
      return this.children[this.children.length - 1] || null;
    }

    get textContent() {
      if (this.nodeType === 3) return this._text;
      if (this.children.length === 0) return this._text;
      return this.children.map((c) => c.textContent).join("");
    }

    set textContent(val) {
      this._text = val == null ? "" : String(val);
      if (this.nodeType !== 3) {
        for (const c of this.children) c.parentNode = null;
        this.children.length = 0;
      }
    }

    get innerText() {
      return this.textContent;
    }

    set innerText(val) {
      this.textContent = val;
    }

    set innerHTML(val) {
      this._text = val == null ? "" : String(val);
      for (const c of this.children) c.parentNode = null;
      this.children.length = 0;
    }

    get innerHTML() {
      return this._text;
    }

    appendChild(child) {
      if (!child) return child;
      if (child.nodeType === 11) {
        const items = [...child.children];
        for (const item of items) this.appendChild(item);
        return child;
      }
      detachFromParent(child);
      child.parentNode = this;
      this.children.push(child);
      return child;
    }

    insertBefore(newNode, refNode) {
      if (!refNode) return this.appendChild(newNode);
      if (newNode.nodeType === 11) {
        const items = [...newNode.children];
        for (const item of items) this.insertBefore(item, refNode);
        return newNode;
      }
      detachFromParent(newNode);
      const idx = this.children.indexOf(refNode);
      newNode.parentNode = this;
      if (idx === -1) {
        this.children.push(newNode);
      } else {
        this.children.splice(idx, 0, newNode);
      }
      return newNode;
    }

    removeChild(child) {
      const idx = this.children.indexOf(child);
      if (idx !== -1) {
        this.children.splice(idx, 1);
        child.parentNode = null;
      }
      return child;
    }

    replaceChild(newChild, oldChild) {
      this.insertBefore(newChild, oldChild);
      this.removeChild(oldChild);
      return oldChild;
    }

    remove() {
      detachFromParent(this);
    }

    setAttribute(k, v) {
      const val = String(v);
      this.attributes[k] = val;
      if (k === "id") this.id = val;
      if (k === "class") this.className = val;
      if (k === "value") this.value = val;
    }

    getAttribute(k) {
      if (k === "id" && this.id) return this.id;
      if (k === "class" && this.className) return this.className;
      return k in this.attributes ? this.attributes[k] : null;
    }

    removeAttribute(k) {
      delete this.attributes[k];
      if (k === "id") this.id = "";
      if (k === "class") this.className = "";
    }

    addEventListener(type, fn) {
      if (!this.listeners[type]) this.listeners[type] = [];
      this.listeners[type].push(fn);
    }

    removeEventListener(type, fn) {
      if (!this.listeners[type]) return;
      this.listeners[type] = this.listeners[type].filter((f) => f !== fn);
    }

    dispatchEvent(evt) {
      const e = evt && typeof evt === "object" ? evt : { type: String(evt) };
      e.target = e.target || this;
      let stopped = false;
      e.preventDefault = e.preventDefault || (() => {});
      e.stopPropagation = e.stopPropagation || (() => {
        stopped = true;
      });
      let cur = this;
      while (cur && !stopped) {
        e.currentTarget = cur;
        const propFn = cur["on" + e.type];
        if (typeof propFn === "function") propFn(e);
        const list = cur.listeners[e.type] || [];
        for (const fn of [...list]) fn(e);
        cur = cur.parentNode;
      }
    }

    click() {
      if (this.disabled) return;
      this.dispatchEvent({ type: "click", button: 0, clientX: 640, clientY: 360 });
    }

    focus() {}
    blur() {}
    requestPointerLock() {}
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 1280, height: 720, right: 1280, bottom: 720 };
    }
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    }
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const c of n.children) {
          if (c.nodeType === 1) {
            if (!sel || c.tagName.toLowerCase() === sel.toLowerCase()) out.push(c);
            walk(c);
          }
        }
      };
      walk(this);
      return out;
    }
  }

  class MockTextNode extends MockNode {
    constructor(text) {
      super(3, "#text");
      this._text = String(text);
    }
    get nodeValue() {
      return this._text;
    }
    set nodeValue(val) {
      this._text = val == null ? "" : String(val);
    }
    get data() {
      return this._text;
    }
    set data(val) {
      this._text = val == null ? "" : String(val);
    }
  }

  const rootEl = new MockNode(1, "div");
  rootEl.id = "root";
  const headEl = new MockNode(1, "head");
  const bodyEl = new MockNode(1, "body");
  bodyEl.appendChild(rootEl);

  const docListeners = {};
  const document = {
    head: headEl,
    body: bodyEl,
    documentElement: new MockNode(1, "html"),
    pointerLockElement: null,
    fullscreenElement: null,
    hidden: false,
    visibilityState: "visible",
    exitPointerLock() {},
    createElement(tag) {
      const node = new MockNode(1, tag);
      if (String(tag).toLowerCase() === "canvas") {
        node.width = 1280;
        node.height = 720;
        node.getContext = (type) => {
          if (type === "webgl" || type === "experimental-webgl" || type === "webgl2") {
            lastGL = createMockWebGL();
            return lastGL;
          }
          return {
            fillStyle: "",
            strokeStyle: "",
            font: "",
            textAlign: "",
            textBaseline: "",
            lineWidth: 1,
            lineCap: "butt",
            lineJoin: "miter",
            globalAlpha: 1,
            shadowColor: "",
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
            clearRect() {},
            fillRect() {},
            strokeRect() {},
            fillText() {},
            strokeText() {},
            measureText: (t) => ({ width: String(t || "").length * 10 }),
            beginPath() {},
            closePath() {},
            moveTo() {},
            lineTo() {},
            rect() {},
            roundRect() {},
            quadraticCurveTo() {},
            bezierCurveTo() {},
            arcTo() {},
            arc() {},
            ellipse() {},
            clip() {},
            fill() {},
            stroke() {},
            save() {},
            restore() {},
            translate() {},
            rotate() {},
            scale() {},
            setTransform() {},
            setLineDash() {},
            createPattern() {
              return {};
            },
            createLinearGradient() {
              return { addColorStop() {} };
            },
            createRadialGradient() {
              return { addColorStop() {} };
            },
          };
        };
      }
      return node;
    },
    createElementNS(ns, tag) {
      const node = this.createElement(tag);
      node.namespaceURI = ns;
      return node;
    },
    createTextNode(text) {
      return new MockTextNode(text);
    },
    createDocumentFragment() {
      return new MockNode(11, "#document-fragment");
    },
    getElementById(id) {
      if (id === "root") return rootEl;
      return null;
    },
    addEventListener(type, fn) {
      if (!docListeners[type]) docListeners[type] = [];
      docListeners[type].push(fn);
    },
    removeEventListener(type, fn) {
      if (!docListeners[type]) return;
      docListeners[type] = docListeners[type].filter((f) => f !== fn);
    },
    querySelector: (s) => bodyEl.querySelector(s),
    querySelectorAll: (s) => bodyEl.querySelectorAll(s),
  };

  const localStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
    clear: () => storage.clear(),
  };

  return { document, rootEl, localStorage, MockNode, getLastGL: () => lastGL };
}

const { document: mockDoc, rootEl, localStorage: mockStorage, MockNode, getLastGL } = createMockDOM();
const activeTimers = new Set();
const winListeners = {};
let rafQueue = new Map();
let rafNextId = 1;
let simNow = 1000;

class MockAudioContext {
  constructor() {
    this.state = "suspended";
    this.destination = {};
    this.currentTime = 0;
    this.sampleRate = 44100;
  }
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  close() {
    return Promise.resolve();
  }
  createOscillator() {
    return {
      type: "sine",
      frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} },
      connect() {},
      start() {},
      stop() {},
    };
  }
  createGain() {
    return {
      gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} },
      connect() {},
    };
  }
  createBiquadFilter() {
    return {
      type: "lowpass",
      frequency: { setValueAtTime() {} },
      connect() {},
    };
  }
  createBuffer() {
    return { getChannelData: () => new Float32Array(1024) };
  }
  createBufferSource() {
    return { buffer: null, connect() {}, start() {}, stop() {} };
  }
}

const sandbox = {
  console,
  Math,
  Date,
  JSON,
  Promise,
  Error,
  RegExp,
  Array,
  Object,
  Map,
  Set,
  Number,
  String,
  Boolean,
  Symbol,
  Float32Array,
  Uint16Array,
  Uint8Array,
  Int32Array,
  queueMicrotask,
  performance: { now: () => simNow },
  HTMLElement: MockNode,
  HTMLCanvasElement: MockNode,
  document: mockDoc,
  localStorage: mockStorage,
  sessionStorage: mockStorage,
  AudioContext: MockAudioContext,
  webkitAudioContext: MockAudioContext,
  navigator: { userAgent: "NodeVM", language: "zh-TW" },
  location: { href: "http://127.0.0.1:5173/", origin: "http://127.0.0.1:5173", pathname: "/", search: "", hash: "" },
  innerWidth: 1280,
  innerHeight: 720,
  devicePixelRatio: 1,
  addEventListener(type, fn) {
    if (!winListeners[type]) winListeners[type] = [];
    winListeners[type].push(fn);
  },
  removeEventListener(type, fn) {
    if (!winListeners[type]) return;
    winListeners[type] = winListeners[type].filter((f) => f !== fn);
  },
  setTimeout(fn, ms, ...args) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      fn(...args);
    }, ms);
    activeTimers.add(id);
    return id;
  },
  clearTimeout(id) {
    activeTimers.delete(id);
    clearTimeout(id);
  },
  setInterval(fn, ms, ...args) {
    const id = setInterval(() => fn(...args), ms);
    activeTimers.add(id);
    return id;
  },
  clearInterval(id) {
    activeTimers.delete(id);
    clearInterval(id);
  },
  requestAnimationFrame(cb) {
    const id = rafNextId++;
    rafQueue.set(id, cb);
    return id;
  },
  cancelAnimationFrame(id) {
    rafQueue.delete(id);
  },
};
sandbox.window = sandbox;
sandbox.self = sandbox;
sandbox.globalThis = sandbox;

function findButtonByText(root, label) {
  for (const el of root.querySelectorAll("button")) {
    if (el.textContent.includes(label)) return el;
  }
  return null;
}

vm.runInNewContext(bundle, sandbox);
assert(typeof sandbox.__BOOT_FOREST_99__ === "function", "window.__BOOT_FOREST_99__ missing");
sandbox.__BOOT_FOREST_99__();

await new Promise((r) => setTimeout(r, 30));

const titleText = rootEl.textContent;
assert(titleText.includes("森林 99 夜"), `Title screen missing '森林 99 夜'. Got: ${titleText.slice(0, 200)}`);
const enterBtn = findButtonByText(rootEl, "走進森林");
assert(enterBtn, "Title screen missing '走進森林' button");
console.log(`  OK  Title screen mounted (${titleText.length} chars)`);

enterBtn.click();
await new Promise((r) => setTimeout(r, 30));

const lobbyText = rootEl.textContent;
const startBtn = findButtonByText(rootEl, "開始遊戲");
assert(startBtn, `Lobby screen missing '開始遊戲' button. Text: ${lobbyText.slice(0, 200)}`);
console.log(`  OK  Clicked '走進森林' -> Lobby rendered (${lobbyText.length} chars)`);

startBtn.click();
await new Promise((r) => setTimeout(r, 50));

const gl = getLastGL();
assert(gl, "WebGL context was not initialized upon starting game");
assert(rootEl.querySelectorAll("canvas").length >= 1, "No <canvas> mounted inside root upon starting game");

for (let frame = 0; frame < 5; frame++) {
  simNow += 16;
  const cbs = [...rafQueue.values()];
  rafQueue.clear();
  for (const cb of cbs) cb(simNow);
  await new Promise((r) => setTimeout(r, 10));
}

assert(
  gl.drawCalls > 50 && gl.drawCalls < 6000,
  `Expected frustum-culled WebGL drawCalls between 51 and 5999 after 5 Lobby frames, got ${gl.drawCalls}`
);
const hudText = rootEl.textContent;
assert(hudText.includes("第") || hudText.includes("日"), `Expected in-game PlayHUD text, got: ${hudText.slice(0, 200)}`);
console.log(`  OK  Clicked '開始遊戲' -> 3D scene built & rendered 5 culled frames (${gl.drawCalls} draw calls, HUD active)`);

for (const id of activeTimers) {
  clearTimeout(id);
  clearInterval(id);
}
activeTimers.clear();
rafQueue.clear();

console.log("[4/4] Verifying live HTTP preview server on http://127.0.0.1:5173 ...");
function fetchRaw(urlPath) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: "127.0.0.1", port: 5173, path: urlPath, timeout: 12000 }, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () =>
        resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString("utf8") })
      );
    });
    req.on("error", reject);
    req.on("timeout", () => {
      req.destroy(new Error(`Timeout fetching ${urlPath}`));
    });
  });
}

const indexRes = await fetchRaw("/");
assert(indexRes.status === 200, `GET / returned ${indexRes.status}`);
assert(indexRes.body.includes("window.__BOOT_FOREST_99__"), "GET / missing inline bundle");
assert(!indexRes.body.includes('import("/src/main.jsx")'), "GET / still references dynamic import /src/main.jsx");
assert(indexRes.body.length > 250000, `GET / unexpectedly small: ${indexRes.body.length} bytes`);
for (const host of FORBIDDEN_EXTERNAL_HOSTS) {
  assert(!indexRes.body.includes(host), `GET / HTML still references external host: ${host}`);
}
console.log(`  OK  GET / (${indexRes.body.length} bytes, zero external CDN/font URLs)`);

const tCache0 = Date.now();
const cachedIndexRes = await fetchRaw("/");
const cachedMs = Date.now() - tCache0;
assert(cachedIndexRes.status === 200, `Cached GET / returned ${cachedIndexRes.status}`);
assert(cachedIndexRes.body.length === indexRes.body.length, "Cached GET / length mismatch");
assert(cachedMs < 1000, `Expected cached GET / in < 1000ms, took ${cachedMs}ms`);
console.log(`  OK  Cached GET / (${cachedMs}ms < 1000ms)`);

const bundleRes = await fetchRaw("/app.bundle.js");
assert(bundleRes.status === 200, `GET /app.bundle.js returned ${bundleRes.status}`);
assert(bundleRes.body.includes("__BOOT_FOREST_99__"), "GET /app.bundle.js missing boot symbol");
console.log(`  OK  GET /app.bundle.js (${bundleRes.body.length} bytes)`);

const favRes = await fetchRaw("/favicon.ico");
assert(favRes.status === 204, `GET /favicon.ico expected 204, got ${favRes.status}`);
console.log("  OK  GET /favicon.ico -> 204");

const mainRes = await fetchRaw("/src/main.jsx");
assert(mainRes.status === 200, `GET /src/main.jsx returned ${mainRes.status}`);
console.log("  OK  GET /src/main.jsx -> 200");

console.log("\nALL CHECKS PASSED!");
