import cpp from '../assets/examples/cpp.wasm?url';
import ts from '../assets/examples/ts.wasm?url';
import python from '../assets/examples/python.wasm?url';
import hashes from '../../runner/integrity.json';

const assets = { cpp, ts, python };
const moduleLimit = 1024 * 1024;
const outputLimit = 4096;
const memoryLimit = 16 * 1024 * 1024;

interface Guest {
  memory: WebAssembly.Memory;
  _initialize(): void;
  run(slot: number): number;
  output(): number;
  remaining: WebAssembly.Global;
}

// Keep the loader outside the guest. No URL, source, stdin or import object
// is ever supplied by a reader. Validate the decoded bytes before compiling.
async function load(lang: keyof typeof assets) {
  const url = new URL(assets[lang], self.location.href);
  if (url.origin !== self.location.origin) throw new Error();
  const response = await fetch(url, {
    credentials: 'omit',
    mode: 'same-origin',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok || !response.body) throw new Error();
  const reader = response.body.getReader();
  const bytes = new Uint8Array(moduleLimit);
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (size + value.byteLength > moduleLimit) {
      void reader.cancel();
      throw new Error();
    }
    bytes.set(value, size);
    size += value.byteLength;
  }
  const data = bytes.subarray(0, size);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  if (Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('') !== hashes.modules[lang])
    throw new Error();
  return data;
}

function execute(bytes: Uint8Array<ArrayBuffer>, slot: number) {
  const module = new WebAssembly.Module(bytes);
  if (WebAssembly.Module.imports(module).length) throw new Error();
  const guest = new WebAssembly.Instance(module).exports as unknown as Guest;
  try {
    guest._initialize();
    const length = guest.run(slot);
    if (
      length <= 0 ||
      length > outputLimit ||
      guest.memory.buffer.byteLength > memoryLimit ||
      guest.remaining.value <= 0
    )
      throw new Error();
    return new TextDecoder('utf-8', { fatal: true })
      .decode(new Uint8Array(guest.memory.buffer, guest.output(), length))
      .trimEnd();
  } finally {
    new Uint8Array(guest.memory.buffer).fill(0);
  }
}

self.onmessage = async ({ data }) => {
  // A one-shot worker accepts a known digest only. Ignore any further messages.
  self.onmessage = null;
  let phase = 'load';
  try {
    if (typeof data !== 'string' || data.length !== 64) throw new Error();
    if (!Object.hasOwn(hashes.slots, data)) throw new Error();
    const entry = hashes.slots[data as keyof typeof hashes.slots];
    if (!entry || !Object.hasOwn(assets, entry.lang)) throw new Error();
    const bytes = await load(entry.lang as keyof typeof assets);
    phase = 'run';
    self.postMessage({ type: 'ready' });
    const start = performance.now();
    const output = execute(bytes, entry.slot);
    self.postMessage({ type: 'result', output, ms: Math.ceil(performance.now() - start) });
  } catch {
    self.postMessage({ type: 'error', phase });
  } finally {
    self.close();
  }
};
