import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { prebuiltAppConfig, CreateWebWorkerMLCEngine, WebWorkerMLCEngineHandler } from '../public/vendor/web-llm.js';

test('bundled runtime supports the selected coding model and worker API', async () => {
  assert.equal(typeof CreateWebWorkerMLCEngine, 'function');
  assert.equal(typeof WebWorkerMLCEngineHandler, 'function');
  const assistant = await readFile(new URL('../public/assistant.js', import.meta.url), 'utf8');
  assert.ok(prebuiltAppConfig.model_list.some(record => assistant.includes(`'${record.model_id}'`)));
  assert.ok(assistant.includes("'Qwen2.5-Coder-1.5B-Instruct-q4f32_1-MLC'"));
});

test('offline shell includes the assistant interface', async () => {
  const worker = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(worker, /public\/assistant\.js\?v=6/);
  assert.match(page, /public\/assistant\.js\?v=6/);
});
