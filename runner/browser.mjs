// Exercise the production files in Chrome. Serve only the local build, even for
// requests originating in a worker. No live server, credentials or open port.
import { chromium } from 'playwright-core';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { setTimeout as wait } from 'node:timers/promises';

const examples = JSON.parse(readFileSync('runner/examples.json', 'utf8'));
const origin = 'https://wuji.test';
const files = new Set(readdirSync('dist', { recursive: true }));
const workerFile = [...files].find((file) => /^_astro\/example\.worker-[\w-]+\.js$/.test(file));
assert.ok(workerFile, 'Missing example worker');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext({
    baseURL: origin,
    serviceWorkers: 'block',
    reducedMotion: 'reduce',
  });
  // Check the exact text sent to the clipboard without changing the developer's clipboard.
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (text) => { window.copiedSample = text; } },
    });
  });
  context.setDefaultTimeout(8000);
  const errors = [];
  const workers = new Set();
  const downloads = [];
  context.on('page', (page) => {
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('worker', (w) => {
      workers.add(w);
      w.on('close', () => workers.delete(w));
    });
  });
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    const name =
      decodeURIComponent(url.pathname.slice(1)) + (url.pathname.endsWith('/') ? 'index.html' : '');
    if (!files.has(name) || request.method() !== 'GET') {
      errors.push(request.method() + ' ' + name);
      return route.abort();
    }
    if (name.endsWith('.wasm')) downloads.push(name);
    return route.fulfill({ path: 'dist/' + name });
  });
  const page = await context.newPage();
  const article = (s) => '/blog/' + s.post + '/';
  async function released() {
    await page.waitForFunction(
      async () => !(await navigator.locks.query()).held.some((l) => l.name.startsWith('wuji:example')),
    );
    for (let i = 0; i < 50 && workers.size; i++) await wait(25);
    assert.equal(workers.size, 0, 'Orphaned worker');
  }
  for (const spec of examples) {
    const before = downloads.length;
    const mobile = spec.slot % 2 === 1;
    await page.setViewportSize(mobile ? { width: 360, height: 780 } : { width: 1280, height: 840 });
    await page.goto(article(spec));
    assert.equal(downloads.length, before, 'Unexpected eager download');
    const block = page.locator('[data-example="' + spec.sha256 + '"]');
    const src = (await block.locator('pre code').textContent()).trim();
    assert.equal(
      createHash('sha256').update(src).digest('hex'),
      spec.sha256,
      'Rendered code differs from approved code',
    );
    await block.locator('.wuji-run').click();
    const output = block.locator('samp');
    await output.waitFor({ state: 'visible' });
    const data = await output.textContent();
    assert.ok(data.length && Buffer.byteLength(data) <= 4096);
    if (spec.post.startsWith('dsa-')) {
      assert.equal(data, spec.expected, spec.post + ' output');
      const blocks = page.locator('.wuji-code-block');
      const chapter = examples.filter((e) => e.post === spec.post);
      assert.deepEqual(
        await blocks.evaluateAll((all) => all.map((b) => b.dataset.example)),
        chapter.map((e) => e.sha256),
        spec.post + ' has an unreviewed or reordered code block',
      );
      if (spec.fixture) {
        await block.locator('.wuji-input summary').click();
        assert.equal(await block.locator('.wuji-driver').textContent(), spec.fixture);
      }
      const parts = [];
      for (const n of spec.requires) {
        parts.push((await blocks.nth(n - 1).locator('pre code').textContent()).trim());
      }
      parts.push(src);
      if (spec.fixture) parts.push(spec.fixture);
      await block.locator('.wuji-copy-sample').click();
      assert.equal(await page.evaluate(() => window.copiedSample), parts.join('\n\n\n') + '\n');
    }
    assert.equal(downloads.length, before + 1);
    assert.ok(downloads.at(-1).startsWith('_astro/' + spec.lang + '-'));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await block.locator('.wuji-run-info button').click();
    assert.equal(await output.textContent(), '');
    await released();
  }
  console.log('Checked all', examples.length, 'published examples, lazy loading and cleanup');
  const path = article(examples[0]);
  await page.goto(path);
  const button = page.locator('.wuji-run').first();
  const status = page.locator('.wuji-result [role=status]').first();
  const other = await context.newPage();
  await other.goto(path);
  const start = async () => {
    await page.reload();
    await button.click();
  };
  const raw = (value) =>
    other.evaluate(
      ({ file, value }) =>
        new Promise((resolve, reject) => {
          const worker = new Worker('/' + file, { type: 'module' });
          const timer = setTimeout(() => {
            worker.terminate();
            reject(new Error('No worker response'));
          }, 5000);
          worker.onmessage = (e) => {
            if (e.data.type === 'ready') return; // the worker must not execute without acknowledgement
            clearTimeout(timer);
            worker.terminate();
            resolve(e.data.type);
          };
          worker.postMessage(value);
        }),
      { file: workerFile, value },
    );
  const count = downloads.length;
  await page
    .locator('[data-example] pre code')
    .first()
    .evaluate((el) => (el.textContent = 'modified example'));
  await button.click();
  await status.getByText(/不一致/).waitFor();
  assert.equal(workers.size, 0);
  await page.reload();
  assert.equal(await raw('0'.repeat(64)), 'error');
  assert.equal(await raw({ id: examples[0].sha256 }), 'error');
  assert.equal(downloads.length, count);
  assert.equal(await raw(examples[0].sha256), 'error');
  await released();

  let resume;
  const gate = new Promise((resolve) => (resume = resolve));
  await context.route('**/*.wasm', async (route) => {
    await gate;
    await route.abort().catch(() => {});
  });
  try {
    const pending = page.waitForRequest('**/*.wasm');
    await button.click();
    await pending;
    await page
      .locator('.wuji-run')
      .nth(1)
      .dispatchEvent('click');
    await page.locator('.wuji-result [role=status]').nth(1).getByText(/已有/).waitFor();
    await other.locator('.wuji-run').first().click();
    await other.locator('.wuji-result [role=status]').first().getByText(/已有/).waitFor();
    assert.equal(await raw(examples[0].sha256), 'busy');
    await button.click();
    await status.getByText(/已停止/).waitFor();
  } finally {
    resume();
    await context.unroute('**/*.wasm');
  }
  await released();
  console.log('Checked unknown IDs, missing acknowledgement, double click, cross-tab and worker locks');
  for (const body of [Buffer.from('damaged'), Buffer.alloc(1024 * 1024 + 1)]) {
    await context.route('**/*.wasm', (route) => route.fulfill({ body }));
    await start();
    await status.getByText(/验证/).waitFor();
    await released();
    await context.unroute('**/*.wasm');
  }
  // Simulate a non-responsive job after the watchdog has been armed.
  await context.route('**/example.worker-*.js', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: "self.onmessage=()=>{self.onmessage=null; self.postMessage({type:'ready'})}",
    }),
  );
  await start();
  await status.getByText(/强制停止/).waitFor();
  await released();
  await start();
  await status.getByText(/正在本机/).waitFor();
  await page.reload();
  await released();
  await context.unroute('**/example.worker-*.js');
  await button.click();
  await page.locator('.wuji-result samp').first().waitFor({ state: 'visible' });
  await released();
  assert.deepEqual(errors, []);
  console.log('Checked integrity, size, watchdog, navigation and retry');
} finally {
  await browser.close();
}
