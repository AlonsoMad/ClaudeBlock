// Parses every src/*.js file without executing it. Failures are syntax errors.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'src');
let failed = false;

for (const f of readdirSync(dir).filter(f => f.endsWith('.js')).sort()) {
  try {
    new vm.Script(readFileSync(path.join(dir, f), 'utf8'), { filename: f });
    console.log(`ok   ${f}`);
  } catch (e) {
    failed = true;
    console.error(`FAIL ${f}: ${e.message}`);
  }
}

if (failed) process.exit(1);
console.log('Syntax check passed.');
