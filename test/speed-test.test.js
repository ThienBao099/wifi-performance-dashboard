import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateMbps, runDownloadTest, MAX_BYTES } from '../src/speed-test.js';
import { createAppServer } from '../src/server.js';

test('converts bytes and milliseconds to decimal Mbps', () => {
  assert.equal(calculateMbps(1_000_000, 1000), 8);
  assert.equal(calculateMbps(10, 0), 0);
});

test('rejects invalid and unsupported URLs before fetching', async () => {
  for (const url of ['not a URL', 'ftp://example.com/file', 'http://example.com/file', 'https://user:pass@example.com/file']) {
    await assert.rejects(runDownloadTest(url, { fetchFile: () => { throw new Error('Unexpected fetch'); } }),
      /valid HTTPS|Use HTTPS|credentials/);
  }
});

test('measures a download and caps the sample size', async () => {
  const result = await runDownloadTest('https://example.com/file', {
    fetchFile: async () => new Response(new Uint8Array(MAX_BYTES + 50))
  });
  assert.equal(result.bytes, MAX_BYTES);
  assert.ok(result.mbps > 0);
});

test('reports empty files and HTTP errors', async () => {
  await assert.rejects(runDownloadTest('https://example.com/file', {
    fetchFile: async () => new Response('')
  }), /empty/);
  await assert.rejects(runDownloadTest('https://example.com/file', {
    fetchFile: async () => new Response(null, { status: 404 })
  }), /HTTP 404/);
});

test('serves the dashboard and validates test requests', async () => {
  const server = createAppServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const page = await fetch(base);
    assert.match(await page.text(), /Wi-Fi Dashboard/);
    const invalid = await fetch(`${base}/api/test`, {
      method: 'POST', body: JSON.stringify({ url: 'invalid' })
    });
    assert.equal(invalid.status, 400);
    assert.equal((await fetch(`${base}/missing`)).status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
