import { readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'svelte/compiler';
import ts from 'typescript';

const workspace = fileURLToPath(new URL('../', import.meta.url));
const allowedImports = new Map([
  ['core', new Set()],
  ['plugin', new Set(['core'])],
  ['providers', new Set(['core'])],
  ['ui', new Set(['core', 'providers'])],
  ['companion', new Set(['core'])],
]);
const ignoredFolders = new Set(['node_modules', 'dist', 'coverage']);
const sourceExtensions = new Set(['.ts', '.tsx', '.mts', '.cts', '.js', '.mjs', '.cjs', '.svelte']);

function* sourceFiles(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory() && !ignoredFolders.has(entry.name)) yield* sourceFiles(path);
    if (entry.isFile() && sourceExtensions.has(extname(path))) yield path;
  }
}

function isModuleCall(node) {
  return (
    ts.isCallExpression(node) &&
    (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
  );
}

function readScriptImports(source, path, offset = 0) {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, false);
  const imports = [];
  function visit(node) {
    const at = node.getStart(file) + offset;
    if (ts.isImportDeclaration(node) || (ts.isExportDeclaration(node) && node.moduleSpecifier)) {
      imports.push({ specifier: node.moduleSpecifier.text, at });
    } else if (
      ts.isImportEqualsDeclaration(node) &&
      ts.isExternalModuleReference(node.moduleReference)
    ) {
      imports.push({ specifier: node.moduleReference.expression?.text, at });
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      imports.push({ specifier: node.argument.literal.text, at });
    } else if (isModuleCall(node)) {
      const first = node.arguments[0];
      imports.push({
        specifier: first && ts.isStringLiteralLike(first) ? first.text : undefined,
        at,
      });
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return imports;
}

function readImports(source, path) {
  if (extname(path) !== '.svelte') return readScriptImports(source, path);

  const { instance, module, fragment } = parse(source, { modern: true, filename: path });
  const imports = [];
  for (const script of [instance, module]) {
    if (!script) continue;
    const { start, end } = script.content;
    imports.push(...readScriptImports(source.slice(start, end), `${path}.ts`, start));
  }
  function visitTemplate(value) {
    if (!value || typeof value !== 'object') return;
    if (value.type === 'ImportExpression') {
      const specifier = value.source?.type === 'Literal' ? value.source.value : undefined;
      imports.push({ specifier, at: value.start });
    }
    for (const child of Object.values(value)) visitTemplate(child);
  }
  visitTemplate(fragment);
  return imports;
}

function violation(specifier, path, packageName, packagesDirectory) {
  if (typeof specifier !== 'string') return 'Use a literal module specifier.';
  if (specifier.startsWith('@rhonde-kit/')) {
    const target = specifier.split('/')[1];
    if (target !== packageName && !allowedImports.get(packageName).has(target)) {
      return `Workspace ${packageName} cannot import ${specifier}.`;
    }
  }
  if (specifier.startsWith('.') || isAbsolute(specifier)) {
    const target = relative(packagesDirectory, resolve(dirname(path), specifier)).split(sep)[0];
    if (target !== packageName)
      return `Use package names across workspace boundaries (${specifier}).`;
  }
  return undefined;
}

export function checkBoundaries(root = workspace) {
  const packagesDirectory = join(root, 'packages');
  const problems = [];
  for (const entry of readdirSync(packagesDirectory, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (!allowedImports.has(entry.name)) {
      problems.push(`Workspace ${entry.name} has no allowed-imports entry.`);
      continue;
    }
    for (const path of sourceFiles(join(packagesDirectory, entry.name))) {
      const source = readFileSync(path, 'utf8');
      for (const { specifier, at } of readImports(source, path)) {
        const problem = violation(specifier, path, entry.name, packagesDirectory);
        if (!problem) continue;
        const line = source.slice(0, at).split('\n').length;
        problems.push(`${relative(root, path)}:${line} ${problem}`);
      }
    }
  }
  return problems;
}

if (import.meta.main) {
  const problems = checkBoundaries();
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
  }
}
