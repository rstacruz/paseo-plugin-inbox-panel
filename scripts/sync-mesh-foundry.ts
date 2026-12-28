// Keeps mesh-foundry/core.js in step with shared/mesh-foundry.ts.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = path.join(root, "shared/mesh-foundry.ts");
const outputPath = path.join(root, "mesh-foundry/core.js");

async function renderCore() {
  const source = await readFile(sourcePath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: "mesh-foundry.ts",
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.CommonJS,
      removeComments: false,
    },
  });
  const body = outputText
    .trimEnd()
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");
  return `// Generated from shared/mesh-foundry.ts by \`npm run lab:sync\`. Do not edit.\n(() => {\n  const exports = {};\n  const module = { exports };\n${body}\n  globalThis.MeshFoundry = module.exports;\n})();\n`;
}

async function main() {
  const expected = await renderCore();
  if (process.argv.includes("--check")) {
    const current = await readFile(outputPath, "utf8").catch(() => "");
    if (current !== expected) {
      console.error("mesh-foundry/core.js is out of date; run `npm run lab:sync`.");
      process.exit(1);
    }
    console.log("mesh-foundry/core.js is up to date");
    return;
  }
  await writeFile(outputPath, expected);
  console.log("wrote mesh-foundry/core.js");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) void main();
