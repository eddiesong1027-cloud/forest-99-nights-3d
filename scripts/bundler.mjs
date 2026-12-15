import fs from "node:fs";
import path from "node:path";
import { babel, transformJSX } from "./jsx-transform.mjs";

const VENDOR_MAP = {
  react: "src/vendor/mini-react.js",
  "react-dom/client": "src/vendor/mini-react.js",
  three: "src/vendor/mini-three.js",
};

function collectAllSourceFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectAllSourceFiles(full, out);
    else if (/\.(js|jsx|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

function getLatestMtimeMs(srcDir) {
  let latest = 0;
  for (const file of collectAllSourceFiles(srcDir)) {
    const mtime = fs.statSync(file).mtimeMs;
    if (mtime > latest) latest = mtime;
  }
  return latest;
}

function toModuleId(rootDir, absPath) {
  return path.relative(rootDir, absPath).split(path.sep).join("/");
}

function resolveImportTarget(rootDir, importerAbsPath, specifier) {
  if (specifier in VENDOR_MAP) {
    const id = VENDOR_MAP[specifier];
    return { id, absPath: path.join(rootDir, id) };
  }
  if (!specifier.startsWith(".")) {
    throw new Error(`Unsupported external package "${specifier}" in ${importerAbsPath}`);
  }
  const targetAbs = path.resolve(path.dirname(importerAbsPath), specifier);
  if (!fs.existsSync(targetAbs)) {
    throw new Error(`Cannot resolve relative import "${specifier}" from ${importerAbsPath}`);
  }
  return { id: toModuleId(rootDir, targetAbs), absPath: targetAbs };
}

function createEsmToCjsPlugin(rootDir, importerAbsPath, enqueueModule) {
  return function esmToCjsPlugin({ types: t }) {
    let importCounter = 0;

    function resolveSpec(spec) {
      const { id, absPath } = resolveImportTarget(rootDir, importerAbsPath, spec);
      enqueueModule(id, absPath);
      return id;
    }

    function nameOf(node) {
      return t.isIdentifier(node) ? node.name : node.value;
    }

    function propKey(name) {
      return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name)
        ? t.identifier(name)
        : t.stringLiteral(name);
    }

    function memberProp(obj, name) {
      const key = propKey(name);
      return t.memberExpression(obj, key, t.isStringLiteral(key));
    }

    return {
      visitor: {
        Program: {
          enter(programPath) {
            programPath.unshiftContainer(
              "body",
              t.expressionStatement(
                t.assignmentExpression(
                  "=",
                  t.memberExpression(t.identifier("exports"), t.identifier("__esModule")),
                  t.booleanLiteral(true)
                )
              )
            );
          },
        },
        ImportDeclaration(importPath) {
          const spec = importPath.node.source.value;
          const resolved = resolveSpec(spec);
          const reqCall = t.callExpression(t.identifier("__require"), [t.stringLiteral(resolved)]);
          const specifiers = importPath.node.specifiers;

          if (!specifiers || specifiers.length === 0) {
            importPath.replaceWith(t.expressionStatement(reqCall));
            return;
          }

          const tmpId = t.identifier(`__imp_${++importCounter}`);
          const statements = [
            t.variableDeclaration("var", [t.variableDeclarator(tmpId, reqCall)]),
          ];

          for (const s of specifiers) {
            if (t.isImportDefaultSpecifier(s)) {
              const checkEsMod = t.logicalExpression(
                "&&",
                tmpId,
                t.memberExpression(tmpId, t.identifier("__esModule"))
              );
              const val = t.conditionalExpression(
                checkEsMod,
                t.memberExpression(tmpId, t.identifier("default")),
                tmpId
              );
              statements.push(
                t.variableDeclaration("var", [t.variableDeclarator(t.identifier(s.local.name), val)])
              );
            } else if (t.isImportNamespaceSpecifier(s)) {
              statements.push(
                t.variableDeclaration("var", [t.variableDeclarator(t.identifier(s.local.name), tmpId)])
              );
            } else if (t.isImportSpecifier(s)) {
              const importedName = nameOf(s.imported);
              statements.push(
                t.variableDeclaration("var", [
                  t.variableDeclarator(t.identifier(s.local.name), memberProp(tmpId, importedName)),
                ])
              );
            }
          }

          importPath.replaceWithMultiple(statements);
        },

        ExportNamedDeclaration(exportPath) {
          const { node } = exportPath;
          if (node.source) {
            const resolved = resolveSpec(node.source.value);
            const tmpId = t.identifier(`__imp_${++importCounter}`);
            const stmts = [
              t.variableDeclaration("var", [
                t.variableDeclarator(
                  tmpId,
                  t.callExpression(t.identifier("__require"), [t.stringLiteral(resolved)])
                ),
              ]),
            ];
            for (const s of node.specifiers) {
              if (t.isExportNamespaceSpecifier(s)) {
                stmts.push(
                  t.expressionStatement(
                    t.assignmentExpression(
                      "=",
                      memberProp(t.identifier("exports"), nameOf(s.exported)),
                      tmpId
                    )
                  )
                );
              } else {
                const localName = nameOf(s.local);
                const expName = nameOf(s.exported);
                stmts.push(
                  t.expressionStatement(
                    t.assignmentExpression(
                      "=",
                      memberProp(t.identifier("exports"), expName),
                      memberProp(tmpId, localName)
                    )
                  )
                );
              }
            }
            exportPath.replaceWithMultiple(stmts);
            return;
          }

          if (node.declaration) {
            const decl = node.declaration;
            let bindingNames = [];
            if (t.isFunctionDeclaration(decl) || t.isClassDeclaration(decl)) {
              if (decl.id) bindingNames = [decl.id.name];
            } else if (t.isVariableDeclaration(decl)) {
              bindingNames = decl.declarations.flatMap((d) =>
                Object.keys(t.getBindingIdentifiers(d.id))
              );
            }
            const exportAssignments = bindingNames.map((name) =>
              t.expressionStatement(
                t.assignmentExpression(
                  "=",
                  memberProp(t.identifier("exports"), name),
                  t.identifier(name)
                )
              )
            );
            exportPath.replaceWithMultiple([decl, ...exportAssignments]);
            return;
          }

          const stmts = node.specifiers.map((s) =>
            t.expressionStatement(
              t.assignmentExpression(
                "=",
                memberProp(t.identifier("exports"), nameOf(s.exported)),
                t.identifier(s.local.name)
              )
            )
          );
          exportPath.replaceWithMultiple(stmts);
        },

        ExportDefaultDeclaration(exportPath) {
          const decl = exportPath.node.declaration;
          if (t.isFunctionDeclaration(decl)) {
            if (decl.id) {
              exportPath.replaceWithMultiple([
                decl,
                t.expressionStatement(
                  t.assignmentExpression(
                    "=",
                    t.memberExpression(t.identifier("exports"), t.identifier("default")),
                    t.identifier(decl.id.name)
                  )
                ),
              ]);
            } else {
              const fnExpr = t.functionExpression(null, decl.params, decl.body, decl.generator, decl.async);
              exportPath.replaceWith(
                t.expressionStatement(
                  t.assignmentExpression(
                    "=",
                    t.memberExpression(t.identifier("exports"), t.identifier("default")),
                    fnExpr
                  )
                )
              );
            }
            return;
          }
          if (t.isClassDeclaration(decl)) {
            if (decl.id) {
              exportPath.replaceWithMultiple([
                decl,
                t.expressionStatement(
                  t.assignmentExpression(
                    "=",
                    t.memberExpression(t.identifier("exports"), t.identifier("default")),
                    t.identifier(decl.id.name)
                  )
                ),
              ]);
            } else {
              const clsExpr = t.classExpression(null, decl.superClass, decl.body, decl.decorators);
              exportPath.replaceWith(
                t.expressionStatement(
                  t.assignmentExpression(
                    "=",
                    t.memberExpression(t.identifier("exports"), t.identifier("default")),
                    clsExpr
                  )
                )
              );
            }
            return;
          }
          exportPath.replaceWith(
            t.expressionStatement(
              t.assignmentExpression(
                "=",
                t.memberExpression(t.identifier("exports"), t.identifier("default")),
                decl
              )
            )
          );
        },

        ExportAllDeclaration(exportPath) {
          const resolved = resolveSpec(exportPath.node.source.value);
          const tmpId = t.identifier(`__imp_${++importCounter}`);
          const helperAst = babel.parseSync(
            `var ${tmpId.name} = __require(${JSON.stringify(resolved)}); Object.keys(${tmpId.name}).forEach(function (k) { if (k !== "default" && k !== "__esModule") exports[k] = ${tmpId.name}[k]; });`,
            { configFile: false, babelrc: false }
          );
          exportPath.replaceWithMultiple(helperAst.program.body);
        },
      },
    };
  };
}

const bundleCache = new Map();

export function buildBundle(rootDir, entryRel = "src/main.jsx") {
  const absRoot = path.resolve(rootDir);
  const srcDir = path.join(absRoot, "src");
  const latestMtime = getLatestMtimeMs(srcDir);
  const cached = bundleCache.get(absRoot);
  if (cached && cached.mtimeMs === latestMtime) {
    return cached.code;
  }

  const queue = [];
  const queuedIds = new Set();
  const compiledModules = new Map();

  function enqueue(id, absPath) {
    if (queuedIds.has(id)) return;
    queuedIds.add(id);
    queue.push({ id, absPath });
  }

  enqueue(entryRel, path.join(absRoot, entryRel));

  while (queue.length > 0) {
    const { id, absPath } = queue.shift();
    let code = fs.readFileSync(absPath, "utf8");
    if (absPath.endsWith(".jsx")) {
      code = transformJSX(code, absPath);
    }
    const cjsPlugin = createEsmToCjsPlugin(absRoot, absPath, enqueue);
    const transformed = babel.transformSync(code, {
      filename: absPath,
      plugins: [cjsPlugin],
      sourceMaps: false,
      configFile: false,
      babelrc: false,
      compact: false,
    });
    compiledModules.set(id, transformed.code);
  }

  const moduleEntries = [];
  for (const [id, body] of compiledModules.entries()) {
    moduleEntries.push(
      `  ${JSON.stringify(id)}: function (exports, __require) {\n${body}\n  }`
    );
  }

  const bundleCode = `(function () {
  window.__BOOT_FOREST_99__ = function (__deps) {
    "use strict";
    var __modules = {
${moduleEntries.join(",\n")}
    };
    var __cache = {};
    function __require(id) {
      if (__deps) {
        if (id === "react" && __deps.React) {
          return __deps.React.__esModule ? __deps.React : Object.assign({ __esModule: true, default: __deps.React }, __deps.React);
        }
        if (id === "react-dom/client" && __deps.ReactDOM) {
          return __deps.ReactDOM.__esModule ? __deps.ReactDOM : Object.assign({ __esModule: true, default: __deps.ReactDOM }, __deps.ReactDOM);
        }
        if (id === "three" && __deps.THREE) {
          return __deps.THREE;
        }
      }
      if (__cache[id]) return __cache[id].exports;
      var factory = __modules[id];
      if (!factory) throw new Error("Unknown bundled module: " + id);
      var mod = { exports: {} };
      __cache[id] = mod;
      factory(mod.exports, __require);
      return mod.exports;
    }
    return __require(${JSON.stringify(entryRel)});
  };
})();\n`;

  bundleCache.set(absRoot, { mtimeMs: latestMtime, code: bundleCode });
  return bundleCode;
}

export function escapeInlineScript(code) {
  return code
    .replace(/<\/script/gi, "<\\/script")
    .replace(/<!--/g, "<\\!--");
}
