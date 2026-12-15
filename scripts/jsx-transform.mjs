import { createRequire } from "node:module";
import fs from "node:fs";

const require = createRequire(import.meta.url);
export const BABEL_ROOT = "/opt/nvm/versions/node/v22.23.5/lib/node_modules/jest/node_modules/@babel";
function loadBabelPkg(pkgName, fallbackSubpath) {
  try {
    return require(pkgName);
  } catch {
    return require(`${BABEL_ROOT}/${fallbackSubpath}`);
  }
}
export const babel = loadBabelPkg("@babel/core", "core");
const syntaxJsx = loadBabelPkg("@babel/plugin-syntax-jsx", "plugin-syntax-jsx");

/**
 * Cleanly trims JSXText following Babel's official React JSX whitespace rules.
 */
function cleanJSXElementLiteralChild(raw) {
  const lines = raw.split(/\r\n|\n|\r/);
  let lastNonEmptyLine = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].match(/[^ \t]/)) lastNonEmptyLine = i;
  }
  let str = "";
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].replace(/\t/g, " ");
    const isFirstLine = i === 0;
    const isLastLine = i === lines.length - 1;
    const isLastNonEmptyLine = i === lastNonEmptyLine;
    if (!isFirstLine) line = line.replace(/^[ ]+/, "");
    if (!isLastLine) line = line.replace(/[ ]+$/, "");
    if (line) {
      if (!isLastNonEmptyLine) line += " ";
      str += line;
    }
  }
  return str;
}

export function jsxToReactPlugin({ types: t }) {
  function convertTagName(node) {
    if (t.isJSXIdentifier(node)) {
      if (/^[a-z]/.test(node.name) || node.name.includes("-")) {
        return t.stringLiteral(node.name);
      }
      return t.identifier(node.name);
    }
    if (t.isJSXMemberExpression(node)) {
      return t.memberExpression(convertTagName(node.object), t.identifier(node.property.name));
    }
    if (t.isJSXNamespacedName(node)) {
      return t.stringLiteral(`${node.namespace.name}:${node.name.name}`);
    }
    throw new Error(`Unsupported JSX tag node: ${node.type}`);
  }

  function convertAttributeValue(val) {
    if (!val) return t.booleanLiteral(true);
    if (t.isStringLiteral(val)) return t.stringLiteral(val.value.replace(/\n\s+/g, " "));
    if (t.isJSXExpressionContainer(val)) return val.expression;
    if (t.isJSXElement(val)) return convertElement(val);
    if (t.isJSXFragment(val)) return convertFragment(val);
    return val;
  }

  function convertAttributes(attrs) {
    if (!attrs || attrs.length === 0) return t.nullLiteral();
    const props = [];
    for (const attr of attrs) {
      if (t.isJSXSpreadAttribute(attr)) {
        props.push(t.spreadElement(attr.argument));
      } else if (t.isJSXAttribute(attr)) {
        const nameNode = attr.name;
        const keyStr = t.isJSXNamespacedName(nameNode)
          ? `${nameNode.namespace.name}:${nameNode.name.name}`
          : nameNode.name;
        const key = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(keyStr)
          ? t.identifier(keyStr)
          : t.stringLiteral(keyStr);
        props.push(t.objectProperty(key, convertAttributeValue(attr.value)));
      }
    }
    return t.objectExpression(props);
  }

  function convertChildren(children) {
    const out = [];
    for (const child of children) {
      if (t.isJSXText(child)) {
        const cleaned = cleanJSXElementLiteralChild(child.value);
        if (cleaned) out.push(t.stringLiteral(cleaned));
      } else if (t.isJSXExpressionContainer(child)) {
        if (!t.isJSXEmptyExpression(child.expression)) {
          out.push(child.expression);
        }
      } else if (t.isJSXElement(child)) {
        out.push(convertElement(child));
      } else if (t.isJSXFragment(child)) {
        out.push(convertFragment(child));
      } else if (t.isJSXSpreadChild(child)) {
        out.push(t.spreadElement(child.expression));
      } else if (t.isExpression(child)) {
        out.push(child);
      }
    }
    return out;
  }

  function createReactCall(tagExpr, propsExpr, childrenExprs) {
    return t.callExpression(
      t.memberExpression(t.identifier("React"), t.identifier("createElement")),
      [tagExpr, propsExpr, ...childrenExprs]
    );
  }

  function convertElement(node) {
    const tag = convertTagName(node.openingElement.name);
    const props = convertAttributes(node.openingElement.attributes);
    const children = convertChildren(node.children);
    return createReactCall(tag, props, children);
  }

  function convertFragment(node) {
    const frag = t.memberExpression(t.identifier("React"), t.identifier("Fragment"));
    const children = convertChildren(node.children);
    return createReactCall(frag, t.nullLiteral(), children);
  }

  return {
    inherits: syntaxJsx.default || syntaxJsx,
    visitor: {
      JSXElement: {
        exit(path) {
          path.replaceWith(convertElement(path.node));
        },
      },
      JSXFragment: {
        exit(path) {
          path.replaceWith(convertFragment(path.node));
        },
      },
    },
  };
}

export function transformJSX(code, filename = "module.jsx") {
  const result = babel.transformSync(code, {
    filename,
    plugins: [jsxToReactPlugin],
    sourceMaps: false,
    configFile: false,
    babelrc: false,
    retainLines: true,
  });
  return result.code;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: node scripts/jsx-transform.mjs <file.jsx>");
    process.exit(1);
  }
  const src = fs.readFileSync(file, "utf8");
  const out = transformJSX(src, file);
  // Verify the transformed JS parses cleanly WITHOUT JSX plugin!
  babel.parseSync(out, {
    filename: file.replace(/\.jsx$/, ".js"),
    sourceType: "module",
    configFile: false,
    babelrc: false,
  });
  console.log(`OK: transformed and validated ${file} (${src.length} -> ${out.length} bytes)`);
}
