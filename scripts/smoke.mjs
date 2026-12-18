// Headless smoke test: loads the game scripts in the exact order index.html declares
// them, inside a vm context with minimal browser stubs. Top-level code runs (level
// generator validation, roulette odds, hook/filter registration, unlock checks, theme
// rebuild), so any load-time error or failed console.assert fails the build.
// The game loop never runs: requestAnimationFrame and timers are stubbed out.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ---- browser stubs: enough for scripts to LOAD, not to play ----
const noop = () => {};
const gradient = () => ({ addColorStop: noop });
const ctx2d = new Proxy({}, {
  get: (t, p) => {
    if (p === 'createLinearGradient' || p === 'createRadialGradient' || p === 'createPattern') return gradient;
    if (p === 'measureText') return () => ({ width: 0 });
    return noop;
  },
  set: () => true,
});
const makeCanvas = () => ({ width: 300, height: 150, style: {}, getContext: () => ctx2d });
const makeElement = () => ({
  style: { setProperty: noop },
  classList: { toggle: noop, add: noop, remove: noop },
  addEventListener: noop,
  querySelector: () => makeElement(),
  innerHTML: '',
  hidden: false,
  offsetWidth: 0,
});

const failures = [];
const sandbox = {
  console: {
    assert: (cond, ...args) => { if (!cond) failures.push(args.join(' ')); },
    log: noop, info: noop, warn: noop, error: noop,
  },
  document: {
    getElementById: id => (id === 'c' ? makeCanvas() : makeElement()),
    createElement: () => makeCanvas(),
    addEventListener: noop,
    body: { style: {} },
  },
  localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
  performance,
  requestAnimationFrame: () => 0,
  addEventListener: noop,
  removeEventListener: noop,
  setInterval: () => 0,
  clearInterval: noop,
  setTimeout: () => 0,
  clearTimeout: noop,
  innerWidth: 1920,
  innerHeight: 1080,
  devicePixelRatio: 1,
  window: {},
};

// ---- script order comes from index.html, so the test can never drift from the page ----
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
if (!scripts.length) {
  console.error('FAIL: no <script src> tags found in index.html');
  process.exit(1);
}

const context = vm.createContext(sandbox);
for (const src of scripts) {
  try {
    vm.runInContext(readFileSync(path.join(root, src), 'utf8'), context, { filename: src });
    console.log(`ok   ${src}`);
  } catch (e) {
    console.error(`FAIL ${src}:\n${e.stack}`);
    process.exit(1);
  }
}

if (failures.length) {
  console.error(`Smoke test FAILED: ${failures.length} in-code assertion(s) failed:`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log(`Smoke test passed: ${scripts.length} scripts loaded, all in-code self-checks green.`);
