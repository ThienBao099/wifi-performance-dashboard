import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateMbps, toMebibytes } from '../public/metrics.js';
import { createPreviewServer } from '../src/preview.js';

test('calculates decimal megabits per second', () => {
  assert.equal(calculateMbps(1_000_000, 1000), 8);
  assert.equal(calculateMbps(100, 0), 0);
});

test('converts bytes to mebibytes', () => {
  assert.equal(toMebibytes(1024 * 1024), 1);
});

test('preview serves the site and its test sample', async () => {
  const server = createPreviewServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    assert.match(await (await fetch(base)).text(), /Wi-Fi Dashboard/);
    const sample = await fetch(`${base}/public/sample.bin?test=1`);
    assert.equal((await sample.arrayBuffer()).byteLength, 4 * 1024 * 1024);
    assert.equal((await fetch(`${base}/missing`)).status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
