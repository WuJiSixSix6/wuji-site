// Keep the page and its one-shot worker on the same limits.
export const downloadMs = 15_000;
export const executionMs = 2_000;
export const outputBytes = 4_096;
export const pageLock = 'wuji:example';
export const executionLock = 'wuji:example:execution';

export async function sha256(bytes: Uint8Array<ArrayBuffer>) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
}
