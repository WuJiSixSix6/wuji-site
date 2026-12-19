// Validate the exact artifacts served by Astro, independently of the browser code.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { Worker, isMainThread, workerData } from 'node:worker_threads';

const json = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const manifest = json('examples.json');
const hashes = json('integrity.json');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const samples = {
  cpp: ['[0, 0, 1, 2, 3, 0, 1]', '[-1, 0, -1, 0, -1, 3, -1]'],
  ts: ['[0,0,1,2,3,0,1]', '"tier": "L3_FRONTIER"'],
  python: [
    '[0, 1, 0, 1, 2, 3, 4, 5, 2]',
    '[0, 2, 4, 6]',
    'abac: False',
    '[0, 1, 2, 3, 2, 3]',
    '[5, 3, 2, 2, 1, 1]',
    '0.22662',
    '0.314909',
    '3.03111',
    '0.03323',
  ],
};

function verifyInputs() {
  const inputs = [
    'build.py',
    'dsa.py',
    'examples.json',
    'tensor.py',
    'python.c',
    'typescript.c',
    'cpp.cpp',
    'output.h',
  ];
  const fixtures = readdirSync(new URL('fixtures/', import.meta.url))
    .filter((x) => x.endsWith('.py'))
    .sort();
  const digest = createHash('sha256');
  for (const name of [...inputs, ...fixtures.map((x) => 'fixtures/' + x)]) {
    digest.update(readFileSync(new URL(name, import.meta.url))).update('\0');
  }
  assert.equal(digest.digest('hex'), hashes.inputs, 'Rebuild the reviewed examples');
  assert.equal(new Set(manifest.map((e) => e.sha256)).size, manifest.length);
  assert.equal(Object.keys(hashes.slots).length, manifest.length);
  for (const example of manifest) {
    assert.match(example.sha256, /^[0-9a-f]{64}$/);
    assert.ok(Object.hasOwn(samples, example.lang));
    assert.deepEqual(hashes.slots[example.sha256], { lang: example.lang, slot: example.slot });
  }
}

function verifyModule(lang) {
  const path = 'src/assets/examples/' + lang + '.wasm';
  const bytes = readFileSync(path);
  assert.ok(bytes.byteLength <= 1024 * 1024);
  assert.equal(sha(bytes), hashes.modules[lang]);
  const module = new WebAssembly.Module(bytes);
  assert.deepEqual(WebAssembly.Module.imports(module), []);
  assert.deepEqual(
    WebAssembly.Module.exports(module)
      .map((e) => e.name)
      .sort(),
    ['_initialize', 'memory', 'output', 'remaining', 'run'],
  );
  const wat = execFileSync('node_modules/.bin/wasm2wat', [path], {
    encoding: 'utf8',
    maxBuffer: 32 << 20,
    timeout: 15000,
  });
  assert.doesNotMatch(wat, /^  \(start |^  \(memory .*shared/m);
  assert.equal(wat.match(/^  \(memory /gm)?.length, 1);
  assert.match(wat, /^  \(memory \(;0;\) \d+ 256\)$/m);
  const loops = wat.match(/^ +loop\b.*\n[^\n]*/gm);
  assert.ok(loops?.length);
  assert.ok(
    loops.every((loop) => loop.endsWith('call $charge')),
    'Every loop needs a budget check',
  );
  const create = () => new WebAssembly.Instance(module).exports;
  const test = create();
  assert.equal(test.remaining.value, 12000000);
  const pages = test.memory.buffer.byteLength / 65536;
  test.memory.grow(256 - pages);
  assert.throws(() => test.memory.grow(1), RangeError);
  const metered = create();
  metered._initialize();
  metered.remaining.value = 5;
  assert.throws(() => metered.run(0), WebAssembly.RuntimeError);
  assert.equal(metered.remaining.value, 0);
  const rejected = create();
  rejected._initialize();
  assert.equal(rejected.run(-1), -1);
  const entries = manifest.filter((s) => s.lang === lang);
  assert.equal(entries.filter((s) => !s.post.startsWith('dsa-')).length, samples[lang].length);
  for (const [slot, item] of entries.entries()) {
    assert.equal(item.slot, slot);
    const guest = create();
    guest._initialize();
    const n = guest.run(slot);
    const label = item.post + ' slot ' + slot;
    assert.ok(n > 0 && n <= 4096, label + ' returned invalid output length ' + n);
    const output = new TextDecoder('utf-8', { fatal: true }).decode(
      new Uint8Array(guest.memory.buffer, guest.output(), n),
    );
    if (item.post.startsWith('dsa-')) {
      assert.ok(item.expected?.length, label);
      assert.equal(output.trimEnd(), item.expected, label);
    } else {
      assert.ok(output.includes(samples[lang][slot]), label);
    }
    assert.ok(guest.remaining.value > 0 && guest.remaining.value < 12000000);
    new Uint8Array(guest.memory.buffer).fill(0);
  }
  console.log(lang, entries.length, 'examples,', loops.length, 'metered loops OK');
}

if (isMainThread) {
  verifyInputs();
  // Bound even a broken offline regression test. No imports or article text are run by Node.
  for (const lang of Object.keys(samples)) {
    await new Promise((resolve, reject) => {
      const worker = new Worker(new URL(import.meta.url), { workerData: lang });
      const timer = setTimeout(() => {
        void worker.terminate();
        reject(new Error('Test timeout: ' + lang));
      }, 25000);
      worker.on('error', reject);
      worker.on('exit', (code) => {
        clearTimeout(timer);
        if (code === 0) resolve();
        else reject(new Error('Check failed: ' + lang));
      });
    });
  }
} else verifyModule(workerData);
