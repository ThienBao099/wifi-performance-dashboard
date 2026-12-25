import { WebWorkerMLCEngineHandler } from './vendor/web-llm.js';

// Keep GPU work off the page's main thread.
const handler = new WebWorkerMLCEngineHandler();
self.onmessage = event => handler.onmessage(event);
