const FRAGMENT = Symbol("mini.react.fragment");
const SVG_NS = "http://www.w3.org/2000/svg";

const UNITLESS_STYLES = new Set([
  "animationIterationCount",
  "boxFlex",
  "boxFlexGroup",
  "boxOrdinalGroup",
  "columnCount",
  "fillOpacity",
  "flex",
  "flexGrow",
  "flexNegative",
  "flexOrder",
  "flexPositive",
  "flexShrink",
  "fontWeight",
  "lineClamp",
  "lineHeight",
  "opacity",
  "order",
  "orphans",
  "scale",
  "stopOpacity",
  "strokeDashoffset",
  "strokeOpacity",
  "strokeWidth",
  "tabSize",
  "widows",
  "zIndex",
  "zoom",
]);

const SVG_ATTR_MAP = {
  className: "class",
  strokeWidth: "stroke-width",
  strokeLinecap: "stroke-linecap",
  strokeLinejoin: "stroke-linejoin",
  strokeDasharray: "stroke-dasharray",
  strokeDashoffset: "stroke-dashoffset",
  fillRule: "fill-rule",
  clipRule: "clip-rule",
};

const BOOLEAN_PROPS = new Set(["disabled", "checked", "selected", "readOnly", "multiple", "hidden", "required", "autoFocus"]);

function normalizeChild(raw) {
  if (raw == null || typeof raw === "boolean") {
    return { kind: "empty", key: null };
  }
  if (Array.isArray(raw)) {
    return {
      kind: "fragment",
      key: null,
      children: raw.map(normalizeChild),
    };
  }
  if (typeof raw === "string" || typeof raw === "number") {
    return { kind: "text", key: null, text: String(raw) };
  }
  if (raw && typeof raw === "object" && raw.$$mr) {
    return raw;
  }
  return { kind: "text", key: null, text: String(raw) };
}

export function createElement(type, props, ...restChildren) {
  const safeProps = props ? { ...props } : {};
  const key = safeProps.key !== undefined ? safeProps.key : null;
  if ("key" in safeProps) delete safeProps.key;

  let rawChildren;
  if (restChildren.length > 0) {
    rawChildren = restChildren;
  } else if (safeProps.children !== undefined) {
    rawChildren = Array.isArray(safeProps.children) ? safeProps.children : [safeProps.children];
  } else {
    rawChildren = [];
  }
  if ("children" in safeProps) delete safeProps.children;

  const children = rawChildren.map(normalizeChild);

  if (type === FRAGMENT) {
    return { $$mr: true, kind: "fragment", key, children };
  }
  if (typeof type === "function") {
    return {
      $$mr: true,
      kind: "comp",
      type,
      key,
      props: { ...safeProps, children: restChildren.length > 1 ? restChildren : restChildren.length === 1 ? restChildren[0] : props?.children },
    };
  }
  return {
    $$mr: true,
    kind: "host",
    type,
    key,
    props: safeProps,
    children,
  };
}

export const Fragment = FRAGMENT;

/* ---------------- Hooks & Scheduler ---------------- */

let activeComp = null;
let activeHookIdx = 0;
let pendingEffects = [];
const activeRoots = new Set();
let renderScheduled = false;

function scheduleRender() {
  if (renderScheduled) return;
  renderScheduled = true;
  queueMicrotask(() => {
    renderScheduled = false;
    flushAllRoots();
  });
}

function flushAllRoots() {
  activeRoots.forEach((root) => {
    if (root._dirty && root._vnode) {
      root._dirty = false;
      root.commit();
    }
  });
}

function depsEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!Object.is(a[i], b[i])) return false;
  }
  return true;
}

export function useState(initial) {
  const comp = activeComp;
  const idx = activeHookIdx++;
  let hook = comp.hooks[idx];
  if (!hook) {
    const val = typeof initial === "function" ? initial() : initial;
    hook = {
      state: val,
      queue: [],
      setState(action) {
        if (hook.queue.length === 0 && typeof action !== "function" && Object.is(hook.state, action)) {
          return;
        }
        hook.queue.push(action);
        comp.root._dirty = true;
        scheduleRender();
      },
    };
    comp.hooks[idx] = hook;
  }
  if (hook.queue.length > 0) {
    let next = hook.state;
    for (let i = 0; i < hook.queue.length; i++) {
      const act = hook.queue[i];
      next = typeof act === "function" ? act(next) : act;
    }
    hook.queue.length = 0;
    hook.state = next;
  }
  return [hook.state, hook.setState];
}

export function useRef(initial) {
  const comp = activeComp;
  const idx = activeHookIdx++;
  if (!comp.hooks[idx]) {
    comp.hooks[idx] = { current: initial };
  }
  return comp.hooks[idx];
}

export function useEffect(fn, deps) {
  const comp = activeComp;
  const idx = activeHookIdx++;
  let hook = comp.hooks[idx];
  if (!hook) {
    hook = { kind: "effect", fn, deps, prevDeps: undefined, cleanup: null, hasRun: false };
    comp.hooks[idx] = hook;
    pendingEffects.push({ comp, hook });
  } else {
    hook.fn = fn;
    hook.deps = deps;
    if (!hook.hasRun || !depsEqual(hook.prevDeps, deps)) {
      pendingEffects.push({ comp, hook });
    }
  }
}

/* ---------------- DOM Props & Events ---------------- */

function resolveEventName(prop, tagName, props) {
  if (prop === "onDoubleClick") return "dblclick";
  if (prop === "onChange") {
    if (tagName === "textarea") return "input";
    if (tagName === "input") {
      const t = (props && props.type ? String(props.type) : "text").toLowerCase();
      if (t !== "checkbox" && t !== "radio") return "input";
    }
    return "change";
  }
  return prop.slice(2).toLowerCase();
}

function setRef(ref, val) {
  if (!ref) return;
  if (typeof ref === "function") ref(val);
  else if (typeof ref === "object") ref.current = val;
}

function updateStyle(dom, prevStyle, nextStyle) {
  const prev = prevStyle || {};
  const next = nextStyle || {};
  for (const k of Object.keys(prev)) {
    if (!(k in next)) {
      dom.style[k] = "";
    }
  }
  for (const k of Object.keys(next)) {
    const val = next[k];
    if (prev[k] === val) continue;
    if (val == null || val === false) {
      dom.style[k] = "";
    } else if (typeof val === "number" && !UNITLESS_STYLES.has(k)) {
      dom.style[k] = val + "px";
    } else {
      dom.style[k] = String(val);
    }
  }
}

function applyDomProps(dom, prevProps, nextProps, tagName, isSvg) {
  const prev = prevProps || {};
  const next = nextProps || {};
  if (!dom.__mrListeners) dom.__mrListeners = {};
  if (!dom.__mrBound) dom.__mrBound = {};

  if (prev.ref && prev.ref !== next.ref) {
    setRef(prev.ref, null);
  }

  // Clear removed props/events
  for (const key of Object.keys(prev)) {
    if (key in next || key === "ref") continue;
    if (key.startsWith("on") && typeof prev[key] === "function") {
      const ev = resolveEventName(key, tagName, prev);
      delete dom.__mrListeners[ev];
    } else if (key === "style") {
      updateStyle(dom, prev.style, null);
    } else if (key === "className") {
      if (isSvg) dom.removeAttribute("class");
      else dom.className = "";
    } else if (BOOLEAN_PROPS.has(key)) {
      dom[key] = false;
    } else if (key === "value") {
      dom.value = "";
    } else if (!isSvg && (key === "tabIndex" || key === "maxLength" || key === "placeholder" || key === "title" || key === "type")) {
      dom.removeAttribute(key.toLowerCase());
    } else {
      const attr = isSvg ? SVG_ATTR_MAP[key] || key : key === "htmlFor" ? "for" : key;
      dom.removeAttribute(attr);
    }
  }

  // Set/update new props
  for (const key of Object.keys(next)) {
    const val = next[key];
    if (key === "ref") {
      setRef(val, dom);
      continue;
    }
    if (key.startsWith("on") && typeof val === "function") {
      const ev = resolveEventName(key, tagName, next);
      dom.__mrListeners[ev] = val;
      if (!dom.__mrBound[ev]) {
        dom.__mrBound[ev] = true;
        const passiveOpt = ev === "touchstart" || ev === "touchmove" || ev === "touchend" ? { passive: false } : false;
        dom.addEventListener(
          ev,
          (e) => {
            const fn = dom.__mrListeners && dom.__mrListeners[ev];
            if (fn) fn(e);
          },
          passiveOpt
        );
      }
      continue;
    }
    if (key.startsWith("on")) continue;

    if (key === "style") {
      if (prev.style !== val) updateStyle(dom, prev.style, val);
      continue;
    }
    if (key === "className") {
      const str = val || "";
      if (isSvg) {
        if (dom.getAttribute("class") !== str) dom.setAttribute("class", str);
      } else {
        if (dom.className !== str) dom.className = str;
      }
      continue;
    }
    if (key === "value") {
      const str = val == null ? "" : String(val);
      if (dom.value !== str) dom.value = str;
      continue;
    }
    if (BOOLEAN_PROPS.has(key)) {
      const b = !!val;
      if (dom[key] !== b) dom[key] = b;
      continue;
    }
    if (!isSvg && (key === "tabIndex" || key === "maxLength" || key === "placeholder" || key === "title" || key === "type")) {
      if (val == null) dom.removeAttribute(key.toLowerCase());
      else if (dom[key] !== val) dom[key] = val;
      continue;
    }
    const attr = isSvg ? SVG_ATTR_MAP[key] || key : key === "htmlFor" ? "for" : key;
    if (val == null || val === false) {
      dom.removeAttribute(attr);
    } else if (val === true) {
      dom.setAttribute(attr, "");
    } else {
      const s = String(val);
      if (dom.getAttribute(attr) !== s) dom.setAttribute(attr, s);
    }
  }
}

/* ---------------- Instance Tree Reconciler ---------------- */

function getHostNodes(inst, out = []) {
  if (!inst || inst.kind === "empty") return out;
  if (inst.kind === "text" || inst.kind === "host") {
    if (inst.dom) out.push(inst.dom);
    return out;
  }
  if (inst.kind === "fragment") {
    for (let i = 0; i < inst.children.length; i++) {
      getHostNodes(inst.children[i], out);
    }
    return out;
  }
  if (inst.kind === "comp" && inst.rendered) {
    getHostNodes(inst.rendered, out);
  }
  return out;
}

function insertNodesBefore(parentDom, nodes, anchor) {
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const expectedNext = i + 1 < nodes.length ? nodes[i + 1] : anchor;
    if (n.parentNode !== parentDom || n.nextSibling !== expectedNext) {
      parentDom.insertBefore(n, anchor || null);
    }
  }
}

function unmountInstance(inst, removeDom) {
  if (!inst || inst.kind === "empty") return;
  if (inst.kind === "text") {
    if (removeDom && inst.dom && inst.dom.parentNode) {
      inst.dom.parentNode.removeChild(inst.dom);
    }
    return;
  }
  if (inst.kind === "host") {
    for (let i = 0; i < inst.children.length; i++) {
      unmountInstance(inst.children[i], false);
    }
    if (inst.props && inst.props.ref) setRef(inst.props.ref, null);
    if (removeDom && inst.dom && inst.dom.parentNode) {
      inst.dom.parentNode.removeChild(inst.dom);
    }
    return;
  }
  if (inst.kind === "fragment") {
    for (let i = 0; i < inst.children.length; i++) {
      unmountInstance(inst.children[i], removeDom);
    }
    return;
  }
  if (inst.kind === "comp") {
    if (inst.rendered) unmountInstance(inst.rendered, removeDom);
    if (inst.hooks) {
      for (let i = 0; i < inst.hooks.length; i++) {
        const h = inst.hooks[i];
        if (h && h.kind === "effect" && typeof h.cleanup === "function") {
          try {
            h.cleanup();
          } catch (err) {
            console.error("Effect cleanup error:", err);
          }
          h.cleanup = null;
        }
      }
    }
  }
}

function canReuse(oldInst, vnode) {
  if (!oldInst || !vnode) return false;
  if (oldInst.kind !== vnode.kind) return false;
  if (vnode.kind === "empty" || vnode.kind === "text" || vnode.kind === "fragment") return true;
  return oldInst.type === vnode.type;
}

function mountInstance(vnode, root, isSvg) {
  if (vnode.kind === "empty") {
    return { kind: "empty", key: vnode.key };
  }
  if (vnode.kind === "text") {
    return {
      kind: "text",
      key: vnode.key,
      text: vnode.text,
      dom: document.createTextNode(vnode.text),
    };
  }
  if (vnode.kind === "fragment") {
    return {
      kind: "fragment",
      key: vnode.key,
      children: vnode.children.map((c) => mountInstance(c, root, isSvg)),
    };
  }
  if (vnode.kind === "host") {
    const childSvg = isSvg || vnode.type === "svg";
    const dom = childSvg
      ? document.createElementNS(SVG_NS, vnode.type)
      : document.createElement(vnode.type);
    applyDomProps(dom, null, vnode.props, vnode.type, childSvg);

    if (vnode.type === "style") {
      const css = vnode.children.map((c) => (c.kind === "text" ? c.text : "")).join("");
      dom.textContent = css;
      return {
        kind: "host",
        type: vnode.type,
        key: vnode.key,
        props: vnode.props,
        isSvg: childSvg,
        cssText: css,
        dom,
        children: [],
      };
    }

    const children = vnode.children.map((c) => mountInstance(c, root, childSvg));
    for (let i = 0; i < children.length; i++) {
      const nodes = getHostNodes(children[i]);
      for (let j = 0; j < nodes.length; j++) dom.appendChild(nodes[j]);
    }
    return {
      kind: "host",
      type: vnode.type,
      key: vnode.key,
      props: vnode.props,
      isSvg: childSvg,
      dom,
      children,
    };
  }
  if (vnode.kind === "comp") {
    const inst = {
      kind: "comp",
      type: vnode.type,
      key: vnode.key,
      props: vnode.props,
      root,
      isSvg,
      hooks: [],
      rendered: null,
    };
    const prevComp = activeComp;
    const prevIdx = activeHookIdx;
    activeComp = inst;
    activeHookIdx = 0;
    let out;
    try {
      out = normalizeChild(vnode.type(vnode.props));
    } finally {
      activeComp = prevComp;
      activeHookIdx = prevIdx;
    }
    inst.rendered = mountInstance(out, root, isSvg);
    return inst;
  }
  return { kind: "empty", key: null };
}

function patchInstance(oldInst, vnode, root, isSvg) {
  if (vnode.kind === "empty") {
    return oldInst;
  }
  if (vnode.kind === "text") {
    if (oldInst.text !== vnode.text) {
      oldInst.text = vnode.text;
      oldInst.dom.nodeValue = vnode.text;
    }
    return oldInst;
  }
  if (vnode.kind === "fragment") {
    oldInst.children = reconcileChildList(oldInst.children, vnode.children, null, root, isSvg);
    return oldInst;
  }
  if (vnode.kind === "host") {
    const dom = oldInst.dom;
    const childSvg = oldInst.isSvg;
    applyDomProps(dom, oldInst.props, vnode.props, vnode.type, childSvg);
    oldInst.props = vnode.props;

    if (vnode.type === "style") {
      const css = vnode.children.map((c) => (c.kind === "text" ? c.text : "")).join("");
      if (oldInst.cssText !== css) {
        oldInst.cssText = css;
        dom.textContent = css;
      }
      return oldInst;
    }

    oldInst.children = reconcileChildList(oldInst.children, vnode.children, dom, root, childSvg);
    return oldInst;
  }
  if (vnode.kind === "comp") {
    oldInst.props = vnode.props;
    const prevComp = activeComp;
    const prevIdx = activeHookIdx;
    activeComp = oldInst;
    activeHookIdx = 0;
    let out;
    try {
      out = normalizeChild(oldInst.type(vnode.props));
    } finally {
      activeComp = prevComp;
      activeHookIdx = prevIdx;
    }
    if (canReuse(oldInst.rendered, out)) {
      oldInst.rendered = patchInstance(oldInst.rendered, out, root, isSvg);
    } else {
      const oldNodes = getHostNodes(oldInst.rendered);
      const anchor = oldNodes.length ? oldNodes[0] : null;
      const parentDom = anchor ? anchor.parentNode : null;
      const nextRendered = mountInstance(out, root, isSvg);
      if (parentDom) {
        insertNodesBefore(parentDom, getHostNodes(nextRendered), anchor);
      }
      unmountInstance(oldInst.rendered, true);
      oldInst.rendered = nextRendered;
    }
    return oldInst;
  }
  return oldInst;
}

function reconcileChildList(oldList, nextVNodes, parentDom, root, isSvg) {
  const hasExplicitKey =
    nextVNodes.some((v) => v.key != null) || oldList.some((o) => o && o.key != null);

  const nextList = new Array(nextVNodes.length);
  const usedOld = new Set();

  if (hasExplicitKey) {
    const keyedOld = new Map();
    for (let i = 0; i < oldList.length; i++) {
      const o = oldList[i];
      if (o && o.key != null) keyedOld.set(String(o.key), i);
    }
    for (let i = 0; i < nextVNodes.length; i++) {
      const vn = nextVNodes[i];
      let matchIdx = -1;
      if (vn.key != null) {
        const k = String(vn.key);
        if (keyedOld.has(k)) {
          const cand = keyedOld.get(k);
          if (!usedOld.has(cand) && canReuse(oldList[cand], vn)) matchIdx = cand;
        }
      } else if (i < oldList.length && !usedOld.has(i) && oldList[i].key == null && canReuse(oldList[i], vn)) {
        matchIdx = i;
      }
      if (matchIdx >= 0) {
        usedOld.add(matchIdx);
        nextList[i] = patchInstance(oldList[matchIdx], vn, root, isSvg);
      } else {
        nextList[i] = mountInstance(vn, root, isSvg);
      }
    }
  } else {
    const shared = Math.min(oldList.length, nextVNodes.length);
    for (let i = 0; i < shared; i++) {
      const oldInst = oldList[i];
      const vn = nextVNodes[i];
      if (canReuse(oldInst, vn)) {
        usedOld.add(i);
        nextList[i] = patchInstance(oldInst, vn, root, isSvg);
      } else {
        nextList[i] = mountInstance(vn, root, isSvg);
      }
    }
    for (let i = shared; i < nextVNodes.length; i++) {
      nextList[i] = mountInstance(nextVNodes[i], root, isSvg);
    }
  }

  for (let i = 0; i < oldList.length; i++) {
    if (!usedOld.has(i)) {
      unmountInstance(oldList[i], true);
    }
  }

  if (parentDom) {
    // Reorder / insert only React-managed child nodes without disturbing external DOM nodes (like Three.js <canvas>)
    let anchor = null;
    for (let i = nextList.length - 1; i >= 0; i--) {
      const nodes = getHostNodes(nextList[i]);
      if (nodes.length > 0) {
        insertNodesBefore(parentDom, nodes, anchor);
        anchor = nodes[0];
      }
    }
  }

  return nextList;
}

function flushEffects() {
  if (pendingEffects.length === 0) return;
  const list = pendingEffects;
  pendingEffects = [];
  for (let i = 0; i < list.length; i++) {
    const { hook } = list[i];
    if (typeof hook.cleanup === "function") {
      try {
        hook.cleanup();
      } catch (err) {
        console.error("Effect cleanup error:", err);
      }
      hook.cleanup = null;
    }
    try {
      const res = hook.fn();
      hook.cleanup = typeof res === "function" ? res : null;
      hook.prevDeps = hook.deps;
      hook.hasRun = true;
    } catch (err) {
      console.error("Effect error:", err);
    }
  }
}

export function createRoot(container) {
  if (!container) throw new Error("createRoot: container element not found");
  const root = {
    container,
    _vnode: null,
    _instance: null,
    _dirty: false,
    commit() {
      const vn = root._vnode;
      if (!vn) return;
      if (root._instance && canReuse(root._instance, vn)) {
        root._instance = patchInstance(root._instance, vn, root, false);
      } else {
        if (root._instance) unmountInstance(root._instance, true);
        root._instance = mountInstance(vn, root, false);
        const nodes = getHostNodes(root._instance);
        for (let i = 0; i < nodes.length; i++) {
          container.appendChild(nodes[i]);
        }
      }
      flushEffects();
    },
    render(element) {
      root._vnode = normalizeChild(element);
      root._dirty = false;
      activeRoots.add(root);
      root.commit();
    },
    unmount() {
      activeRoots.delete(root);
      if (root._instance) {
        unmountInstance(root._instance, true);
        root._instance = null;
      }
      root._vnode = null;
    },
  };
  return root;
}

const React = {
  Fragment,
  createElement,
  useState,
  useRef,
  useEffect,
  createRoot,
};

export default React;
