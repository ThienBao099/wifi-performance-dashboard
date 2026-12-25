// Optional local preview for developers. The published site needs no Node.js.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Map([
  ['/', ['../index.html', 'text/html; charset=utf-8']],
  ['/public/lecture-reader.js', ['../public/lecture-reader.js', 'text/javascript; charset=utf-8']],
  ['/public/vendor/pdf.mjs', ['../public/vendor/pdf.mjs', 'text/javascript; charset=utf-8']],
  ['/public/vendor/pdf.worker.mjs', ['../public/vendor/pdf.worker.mjs', 'text/javascript; charset=utf-8']],
  ['/public/arctic-motion.js', ['../public/arctic-motion.js', 'text/javascript; charset=utf-8']],
  ['/public/app.js', ['../public/app.js', 'text/javascript; charset=utf-8']],
  ['/public/metrics.js', ['../public/metrics.js', 'text/javascript; charset=utf-8']],
  ['/public/workspace.js', ['../public/workspace.js', 'text/javascript; charset=utf-8']],
  ['/public/assistant.js', ['../public/assistant.js', 'text/javascript; charset=utf-8']],
  ['/public/chat-budget.js', ['../public/chat-budget.js', 'text/javascript; charset=utf-8']],
  ['/public/ai-worker.js', ['../public/ai-worker.js', 'text/javascript; charset=utf-8']],
  ['/public/vendor/web-llm.js', ['../public/vendor/web-llm.js', 'text/javascript; charset=utf-8']],
  ['/sw.js', ['../sw.js', 'text/javascript; charset=utf-8']],
  ['/index.html', ['../index.html', 'text/html; charset=utf-8']],
  ['/public/styles.css', ['../public/styles.css', 'text/css; charset=utf-8']],
  ['/public/guardian-mark.png', ['../public/guardian-mark.png', 'image/png']],
  ['/public/sample.bin', ['../public/sample.bin', 'application/octet-stream']]
]);

export function createPreviewServer() {
  return createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    const entry = files.get(path);
    if (request.method !== 'GET' || !entry) {
      response.writeHead(404).end('Not found');
      return;
    }
    try {
      const content = await readFile(new URL(entry[0], import.meta.url));
      response.writeHead(200, { 'Content-Type': entry[1] }).end(content);
    } catch {
      response.writeHead(500).end('Unable to load file');
    }
  });
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href) {
  createPreviewServer().listen(Number(process.env.PORT || 3000), '127.0.0.1', () => {
    console.log(`Preview at http://127.0.0.1:${process.env.PORT || 3000}`);
  });
}
