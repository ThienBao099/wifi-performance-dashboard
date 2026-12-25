import { calculateMbps, toMebibytes } from './metrics.js';

const button = document.querySelector('#run');
const status = document.querySelector('#status');

button.addEventListener('click', async () => {
  button.disabled = true;
  status.textContent = 'Testing download…';
  try {
    // A unique query avoids reusing a cached browser response on later tests.
    const sample = new URL('./public/sample.bin', document.baseURI);
    sample.searchParams.set('test', `${Date.now()}-${Math.random()}`);
    const started = performance.now();
    const response = await fetch(sample, { cache: 'no-store', signal: AbortSignal.timeout(30000) });
    const responseMs = performance.now() - started;
    if (!response.ok) throw new Error(`Server returned HTTP ${response.status}.`);
    const data = await response.arrayBuffer();
    const elapsedMs = performance.now() - started;
    if (!data.byteLength) throw new Error('The test file was empty.');

    document.querySelector('#speed').textContent = calculateMbps(data.byteLength, elapsedMs).toFixed(2);
    document.querySelector('#response').textContent = Math.round(responseMs);
    document.querySelector('#size').textContent = toMebibytes(data.byteLength).toFixed(2);
    status.textContent = `Test completed in ${(elapsedMs / 1000).toFixed(2)} seconds.`;
  } catch (error) {
    status.textContent = `Test failed: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});
