import { downloadMs, executionMs, outputBytes, pageLock, sha256 } from './example-policy';

const busyMessage = '已有示例在运行，请先停止或等它结束。';
const loadError = '无法加载或验证运行环境，请刷新页面后重试。';
const runError = '示例异常或超过资源上限，已终止。';
const timeoutMessage = '运行超过 2 秒，已强制停止。';
let active: AbortController | null = null;
let lastStart = -Infinity;

type Show = (message: string, output?: string) => void;

function runOnce(id: string, signal: AbortSignal, show: Show) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) return resolve();
    const worker = new Worker(new URL('./example.worker.ts', import.meta.url), { type: 'module' });
    let settled = false;
    let running = false;
    let timer = window.setTimeout(() => finish('下载超时，已停止。'), downloadMs);
    const stop = () => finish('已停止运行。');
    function finish(message: string, output?: string) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal.removeEventListener('abort', stop);
      worker.terminate();
      show(message, output);
      resolve();
    }
    signal.addEventListener('abort', stop, { once: true });
    worker.onerror = worker.onmessageerror = () => finish(running ? runError : loadError);
    worker.onmessage = ({ data }) => {
      if (settled) return;
      if (data?.type === 'busy' && !running) return finish(busyMessage);
      if (data?.type === 'timeout' && running) return finish(timeoutMessage);
      if (data?.type === 'ready' && !running) {
        running = true;
        clearTimeout(timer);
        timer = window.setTimeout(() => finish(timeoutMessage), executionMs);
        show('正在本机运行…');
        worker.postMessage('start');
      } else if (
        data?.type === 'result' &&
        running &&
        typeof data.output === 'string' &&
        data.output.length <= outputBytes &&
        new TextEncoder().encode(data.output).length <= outputBytes &&
        Number.isSafeInteger(data.ms) &&
        data.ms >= 0 &&
        data.ms <= executionMs
      ) {
        finish('运行完成 · ' + data.ms + ' 毫秒', data.output);
      } else {
        finish(running ? runError : loadError);
      }
    };
    try {
      worker.postMessage(id);
    } catch {
      finish(loadError);
    }
  });
}

window.addEventListener('pagehide', () => active?.abort());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) active?.abort();
});

for (const block of document.querySelectorAll<HTMLElement>('.wuji-code-block[data-example]')) {
  const button = block.querySelector<HTMLButtonElement>('.wuji-run')!;
  const id = block.dataset.example!;
  const original = button.textContent!;
  const panel = block.querySelector<HTMLElement>('.wuji-result')!;
  const status = panel.querySelector<HTMLElement>('[role=status]')!;
  const output = panel.querySelector('samp')!;
  let job: AbortController | undefined;
  const show: Show = (message, text) => {
    panel.hidden = false;
    status.textContent = message;
    output.textContent = text ?? '';
    output.hidden = text === undefined;
  };
  panel.querySelector('.wuji-run-info button')!.addEventListener('click', () => {
    job?.abort();
    panel.querySelector('details')?.removeAttribute('open');
    panel.hidden = true;
    output.textContent = status.textContent = '';
    button.focus({ preventScroll: true });
  });
  button.hidden = false;
  button.addEventListener('click', async () => {
    if (job) return job.abort();
    if (active) return show(busyMessage);
    if (performance.now() - lastStart < 600) return show('操作太快，请稍后再试。');
    if (
      !window.isSecureContext ||
      !navigator.locks ||
      !window.Worker ||
      !window.WebAssembly ||
      !crypto.subtle
    )
      return show('当前浏览器无法提供所需隔离环境，请使用新版浏览器访问 HTTPS 页面。');
    if (document.hidden) return;
    lastStart = performance.now();
    const controller = new AbortController();
    active = job = controller;
    button.textContent = '停止';
    button.classList.add('running');
    show('正在加载本机运行环境…');
    try {
      await navigator.locks.request(pageLock, { mode: 'exclusive', ifAvailable: true }, async (lock) => {
        if (controller.signal.aborted) return;
        if (!lock) return show(busyMessage);
        // Never send source to the worker, even when the displayed snippet changed.
        const source = block.querySelector('pre code')?.textContent?.trim();
        if (
          !source ||
          source.length > 65536 ||
          (await sha256(new TextEncoder().encode(source))) !== id
        ) {
          return show('页面代码与已审核示例不一致，已取消运行。');
        }
        await runOnce(id, controller.signal, show);
      });
    } catch {
      show(loadError);
    } finally {
      if (controller.signal.aborted && !panel.hidden) show('已停止运行。');
      active = null;
      job = undefined;
      button.classList.remove('running');
      button.textContent = original;
    }
  });
}
