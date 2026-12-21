import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const appPath = path.join(root, 'src/AuthenticatedApp.jsx');
const manifestPath = path.join(root, 'src/styles/authenticated.css');
const failures = [];

const budgets = Object.freeze({
  manifestImports: 28,
  importantDeclarations: 1100,
  sourceLines: 19_320,
  sourceBytes: 657_000,
});

function fail(message) {
  failures.push(message);
}

function relative(file) {
  return path.relative(root, file).replaceAll(path.sep, '/');
}

if (!fs.existsSync(manifestPath)) {
  fail('The authenticated stylesheet manifest is missing.');
} else {
  const app = fs.readFileSync(appPath, 'utf8');
  const directStyleImports = [...app.matchAll(/import\s+['"]\.\/styles\/([^'"]+\.css)['"]/g)].map(match => match[1]);
  if (directStyleImports.length !== 1 || directStyleImports[0] !== 'authenticated.css') {
    fail(`AuthenticatedApp must have one stylesheet entry; found ${directStyleImports.length}.`);
  }

  const manifest = fs.readFileSync(manifestPath, 'utf8');
  const importSpecifiers = [...manifest.matchAll(/@import\s+['"]([^'"]+)['"]\s*;/g)].map(match => match[1]);
  const uniqueImports = new Set(importSpecifiers);

  if (importSpecifiers.length !== budgets.manifestImports) {
    fail(`Authenticated CSS import budget exceeded or changed (${importSpecifiers.length}/${budgets.manifestImports}).`);
  }
  if (uniqueImports.size !== importSpecifiers.length) {
    fail('Authenticated CSS manifest contains duplicate imports.');
  }
  if (importSpecifiers.at(-1) !== './release-159-mobile-accessibility.css') {
    fail('The mobile accessibility gate must remain the final authenticated stylesheet.');
  }

  let bytes = 0;
  let lines = 0;
  let important = 0;
  for (const specifier of importSpecifiers) {
    const file = path.resolve(path.dirname(manifestPath), specifier);
    if (!file.startsWith(path.dirname(manifestPath)) || !fs.existsSync(file)) {
      fail(`Authenticated CSS manifest has an unresolved import: ${specifier}`);
      continue;
    }
    const source = fs.readFileSync(file, 'utf8');
    bytes += Buffer.byteLength(source);
    lines += source.split(/\r?\n/).length;
    important += (source.match(/!important\b/g) || []).length;
  }

  if (important > budgets.importantDeclarations) {
    fail(`Authenticated !important budget exceeded (${important}/${budgets.importantDeclarations}).`);
  }
  if (lines > budgets.sourceLines) {
    fail(`Authenticated CSS line budget exceeded (${lines}/${budgets.sourceLines}).`);
  }
  if (bytes > budgets.sourceBytes) {
    fail(`Authenticated CSS byte budget exceeded (${bytes}/${budgets.sourceBytes}).`);
  }

  if (!failures.length) {
    console.log('\nFlorivow CSS budget passed.');
    console.log(`  ✓ 1 authenticated CSS entry (${importSpecifiers.length} ordered source modules)`);
    console.log(`  ✓ ${important}/${budgets.importantDeclarations} !important declarations`);
    console.log(`  ✓ ${lines}/${budgets.sourceLines} source lines`);
    console.log(`  ✓ ${bytes}/${budgets.sourceBytes} source bytes`);
  }
}

if (failures.length) {
  console.error('\nFlorivow CSS budget failed:\n');
  failures.forEach(message => console.error(`  ✗ ${message}`));
  process.exitCode = 1;
}
