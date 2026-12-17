import { readdir, readFile, writeFile, utimes, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, gzip, constants } from 'node:zlib';

const br = promisify(brotliCompress);
const gz = promisify(gzip);
const files = (await readdir('dist', { recursive: true })).filter((name) =>
  /\.(?:html|css|js|json|svg|xml|txt|wasm)$/.test(name),
);

let original = 0;
let compressed = 0;
async function worker() {
  while (files.length) {
    const name = join('dist', files.pop());
    const data = await readFile(name);
    if (data.length < 1024) continue;

    const { mtime } = await stat(name);
    const [brotli, gzipData] = await Promise.all([
      br(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }),
      gz(data, { level: 9 }),
    ]);
    for (const [ext, bytes] of [
      ['.br', brotli],
      ['.gz', gzipData],
    ]) {
      await writeFile(name + ext, bytes);
      await utimes(name + ext, mtime, mtime);
    }
    original += data.length;
    compressed += brotli.length;
  }
}
await Promise.all([worker(), worker()]);
console.log(
  `Precompressed static files: ${original} bytes → ${compressed} bytes (Brotli), gzip fallback included.`,
);
