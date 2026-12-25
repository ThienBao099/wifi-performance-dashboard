// Limit each test so an accidental large download cannot run indefinitely.
export const MAX_BYTES = 10 * 1024 * 1024;
export const TIMEOUT_MS = 15000;

export function calculateMbps(bytes, milliseconds) {
  return milliseconds > 0 ? (bytes * 8) / (milliseconds * 1000) : 0;
}

// The user chooses a downloadable file. No background tests are performed.
export async function runDownloadTest(input, { fetchFile = fetch } = {}) {
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new Error('Enter a valid HTTPS file URL.');
  }
  const localTest = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !localTest) {
    throw new Error('Use HTTPS, or localhost for a local test.');
  }
  if (url.username || url.password) throw new Error('URLs with credentials are not supported.');

  const started = performance.now();
  const response = await fetchFile(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    redirect: 'error',
    cache: 'no-store'
  });
  const firstResponseMs = performance.now() - started;
  if (!response.ok) throw new Error(`The file server returned HTTP ${response.status}.`);
  if (!response.body) throw new Error('The file server returned no content.');

  let bytes = 0;
  const reader = response.body.getReader();
  try {
    while (bytes < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += Math.min(value.byteLength, MAX_BYTES - bytes);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const elapsedMs = performance.now() - started;
  if (!bytes) throw new Error('The file was empty. Choose a larger file.');
  return {
    bytes,
    elapsedMs: Math.round(elapsedMs),
    firstResponseMs: Math.round(firstResponseMs),
    mbps: Math.round(calculateMbps(bytes, elapsedMs) * 100) / 100
  };
}
