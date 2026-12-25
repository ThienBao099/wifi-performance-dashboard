import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { runDownloadTest } from './speed-test.js';

const files = new Map([
  ['/', ['../public/index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['../public/app.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['../public/styles.css', 'text/css; charset=utf-8']]
]);

function json(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(data));
}

export function createAppServer() {
  return createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (request.method === 'GET' && files.has(path)) {
      const [file, type] = files.get(path);
      try {
        const content = await readFile(fileURLToPath(new URL(file, import.meta.url)));
        response.writeHead(200, { 'Content-Type': type });
        response.end(content);
      } catch {
        json(response, 500, { error: 'Could not load the dashboard.' });
      }
      return;
    }
    if (request.method === 'POST' && path === '/api/test') {
      try {
        let body = '';
        for await (const chunk of request) {
          body += chunk;
          if (body.length > 4096) throw new Error('Request is too large.');
        }
        const { url } = JSON.parse(body);
        json(response, 200, await runDownloadTest(url));
      } catch (error) {
        json(response, 400, { error: error.message || 'Download test failed.' });
      }
      return;
    }
    json(response, 404, { error: 'Page not found.' });
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT || 3000);
  createAppServer().listen(port, '127.0.0.1', () => {
    console.log(`Open http://127.0.0.1:${port} in your browser.`);
  });
}
