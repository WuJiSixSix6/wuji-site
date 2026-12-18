import cpp from '../assets/examples/cpp.wasm?url';
import ts from '../assets/examples/ts.wasm?url';
import python from '../assets/examples/python.wasm?url';
import hashes from '../../runner/integrity.json';
import { downloadMs, executionMs, outputBytes, executionLock, sha256 } from './example-policy';

const assets = { cpp, ts, python };
const moduleLimit = 1024 * 1024;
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
async function load(lang: keyof typeof assets, signal: AbortSignal) {
  const url = new URL(assets[lang], self.location.href);
  if (url.origin !== self.location.origin) throw new Error();
  const response = await fetch(url, {
    signal,
    credentials: 'omit',
    mode: 'same-origin',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  });
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > moduleLimit)
    throw new Error();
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
  if ((await sha256(data)) !== hashes.modules[lang]) throw new Error();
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
      length > outputBytes ||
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

// The page arms its watchdog before sending this one allowed acknowledgement.
// A missing or invalid acknowledgement must release the execution lock too.
function awaitStart() {
  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error()), executionMs);
    self.onmessage = ({ data }) => {
      self.onmessage = null;
      clearTimeout(timeout);
      if (data === 'start') resolve();
      else reject(new Error());
    };
    self.postMessage({ type: 'ready' });
  });
}

async function run(lang: keyof typeof assets, slot: number) {
  // A separate lock here guards the actual entry point even outside the article UI.
  return navigator.locks.request(executionLock, { ifAvailable: true }, async (lock) => {
    if (!lock) return { type: 'busy' };
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), downloadMs);
    let bytes: Uint8Array<ArrayBuffer> | undefined;
    try {
      bytes = await load(lang, controller.signal);
      clearTimeout(timer);
      await awaitStart();
      const start = performance.now();
      const output = execute(bytes, slot);
      const ms = Math.ceil(performance.now() - start);
      if (ms > executionMs) return { type: 'timeout' };
      return { type: 'result', output, ms };
    } finally {
      clearTimeout(timer);
      controller.abort();
      bytes?.fill(0);
    }
  });
}

self.onmessage = async ({ data }) => {
  self.onmessage = null;
  try {
    if (typeof data !== 'string' || data.length !== 64 || !Object.hasOwn(hashes.slots, data))
      throw new Error();
    const entry = hashes.slots[data as keyof typeof hashes.slots];
    if (!entry || !Object.hasOwn(assets, entry.lang)) throw new Error();
    const message = await run(entry.lang as keyof typeof assets, entry.slot);
    self.postMessage(message);
  } catch {
    self.postMessage({ type: 'error' });
  } finally {
    self.close();
  }
};
