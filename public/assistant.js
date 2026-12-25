import { buildPrompt, failureKind } from './chat-budget.js';

const modelSelect = document.querySelector('#model-select');
const launch = document.querySelector('#assistant-launch');
const panel = document.querySelector('#assistant');
const expand = document.querySelector('#expand-assistant');
const close = document.querySelector('#close-assistant');
const scope = new URL('../', import.meta.url).href;
const runtimeCache = `wifi-ai-runtime-${scope}`;
const runtimeFiles = ['./vendor/web-llm.js', './ai-worker.js'].map(path => new URL(path, import.meta.url).href);
const load = document.querySelector('#load-model');
const remove = document.querySelector('#remove-model');
const state = document.querySelector('#ai-state');
const progress = document.querySelector('#ai-progress');
const messages = document.querySelector('#chat-messages');
const form = document.querySelector('#chat-form');
const input = document.querySelector('#chat-input');
const send = document.querySelector('#send-chat');
const stop = document.querySelector('#stop-chat');
const clear = document.querySelector('#clear-chat');
let engine = null;
let worker = null;
let busy = false;
let conversation = [];
let lastOpener = launch;

const instructions = {
  general: 'You are a helpful general-purpose assistant. Give clear, thoughtful answers and be honest about uncertainty.',
  coding: 'You are a helpful coding assistant. Explain your reasoning briefly, provide clear code examples, and suggest tests for bugs. Be honest about uncertainty.'
};

function setPanelOpen(open, opener = launch) {
  if (open) lastOpener = opener;
  panel.hidden = !open;
  launch.hidden = open;
  launch.setAttribute('aria-expanded', String(open));
  document.querySelector('a[href="#assistant"]').setAttribute('aria-expanded', String(open));
  window.dispatchEvent(new Event('assistant-visibility'));
  if (open) close.focus();
  else {
    if (location.hash === '#assistant') history.replaceState(null, '', location.pathname + location.search);
    lastOpener.focus();
  }
}

launch.addEventListener('click', () => setPanelOpen(true));
document.querySelector('a[href="#assistant"]').addEventListener('click', event => {
  event.preventDefault();
  setPanelOpen(true, event.currentTarget);
});
close.addEventListener('click', () => setPanelOpen(false));
expand.addEventListener('click', () => {
  const expanded = panel.classList.toggle('expanded');
  expand.textContent = expanded ? 'Shrink' : 'Expand';
  expand.setAttribute('aria-pressed', String(expanded));
});
panel.addEventListener('keydown', event => {
  if (event.key === 'Escape') setPanelOpen(false);
});
window.addEventListener('hashchange', () => {
  if (location.hash === '#assistant') setPanelOpen(true);
});
if (location.hash === '#assistant') setPanelOpen(true);

function updateControls() {
  load.textContent = engine ? 'Unload model' : 'Load local model';
  load.disabled = busy;
  remove.disabled = busy;
  input.disabled = !engine || busy;
  send.disabled = !engine || busy;
  stop.disabled = !busy || !engine;
  clear.disabled = busy;
  modelSelect.disabled = busy || Boolean(engine);
}

function showEmpty() {
  const empty = document.createElement('p');
  empty.className = 'empty';
  empty.textContent = engine ? 'Ask a coding question to start.' : 'Load the model to start a conversation.';
  messages.replaceChildren(empty);
}

// Render model output as text. Fenced code blocks get their own copy button.
function renderAnswer(container, text) {
  container.replaceChildren();
  const parts = text.split(/(```[\s\S]*?```)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('```') && part.endsWith('```')) {
      const code = part.slice(3, -3).replace(/^[^\n]*\n/, '');
      const block = document.createElement('div');
      block.className = 'code-block';
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'secondary';
      copy.textContent = 'Copy code';
      copy.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(code);
          copy.textContent = 'Copied';
        } catch { copy.textContent = 'Copy unavailable'; }
      });
      const pre = document.createElement('pre');
      const element = document.createElement('code');
      element.textContent = code;
      pre.append(element);
      block.append(copy, pre);
      container.append(block);
    } else {
      const paragraph = document.createElement('p');
      paragraph.className = 'chat-text';
      paragraph.textContent = part;
      container.append(paragraph);
    }
  }
}

function addMessage(role, text = '') {
  messages.querySelector('.empty')?.remove();
  const card = document.createElement('article');
  card.className = `chat-message ${role}`;
  const label = document.createElement('b');
  label.textContent = role === 'user' ? 'You' : 'Coding assistant';
  const body = document.createElement('div');
  renderAnswer(body, text);
  card.append(label, body);
  messages.append(card);
  messages.scrollTop = messages.scrollHeight;
  return body;
}

async function prepareRuntime() {
  const cache = await caches.open(runtimeCache);
  for (const url of runtimeFiles) {
    if (!(await cache.match(url))) {
      if (!navigator.onLine) throw new Error('Connect once to download the AI runtime.');
      await cache.add(new Request(url, { cache: 'reload' }));
    }
  }
}

async function unload() {
  try { if (engine) await engine.unload(); }
  finally {
    worker?.terminate();
    worker = null;
    engine = null;
  }
}

async function startEngine() {
  const webllm = await import('./vendor/web-llm.js');
  worker = new Worker(new URL('./ai-worker.js', import.meta.url), { type: 'module' });
  const workerFailure = new Promise((_, reject) => {
    worker.addEventListener('error', () => reject(new Error('The AI worker could not start.')), { once: true });
  });
  return Promise.race([
    webllm.CreateWebWorkerMLCEngine(worker, modelSelect.value, {
      initProgressCallback: report => { progress.textContent = report.text; }
    }, { context_window_size: 4096 }),
    workerFailure
  ]);
}

load.addEventListener('click', async () => {
  busy = true;
  updateControls();
  try {
    if (engine) {
      await unload();
      state.textContent = 'Model unloaded';
      progress.textContent = 'The saved model remains available for offline use.';
      await checkSavedModel();
      return;
    }
    if (!navigator.gpu) throw new Error('WebGPU is unavailable in this browser or device.');
    state.textContent = 'Loading model';
    progress.textContent = 'Preparing the local runtime…';
    await prepareRuntime();
    const webllm = await import('./vendor/web-llm.js');
    if (!navigator.onLine && !(await webllm.hasModelInCache(modelSelect.value))) {
      throw new Error('Connect to download the model first.');
    }
    engine = await startEngine();
    state.textContent = 'Model ready';
    progress.textContent = 'Model loaded locally. You can use chat offline after caching finishes.';
    remove.hidden = false;
    if (!conversation.length) showEmpty();
  } catch (error) {
    worker?.terminate();
    worker = null;
    engine = null;
    state.textContent = 'Model unavailable';
    progress.textContent = error.message;
  } finally {
    busy = false;
    updateControls();
    if (engine) input.focus();
    else if (navigator.gpu) checkSavedModel().catch(() => {});
  }
});

remove.addEventListener('click', async () => {
  if (!confirm('Remove the downloaded AI model from this browser? You can download it again later.')) return;
  busy = true;
  updateControls();
  try {
    await unload();
    const webllm = await import('./vendor/web-llm.js');
    await webllm.deleteModelAllInfoInCache(modelSelect.value);
    state.textContent = 'Model removed';
    progress.textContent = 'The saved model was removed.';
    remove.hidden = true;
  } catch (error) { progress.textContent = error.message; }
  finally { busy = false; updateControls(); }
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!engine || busy || !text) return;
  busy = true;
  updateControls();
  input.value = '';
  conversation.push({ role: 'user', content: text });
  addMessage('user', text);
  const body = addMessage('assistant', 'Thinking…');
  let answer = '';
  let truncated = false;
  const budgetStatus = document.querySelector('#chat-budget');
  try {
    const system = modelSelect.value.includes('Coder') ? instructions.coding : instructions.general;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const history = attempt ? conversation.slice(-1) : conversation;
        const plan = await buildPrompt(value => engine.tokenize(value), system, history, attempt ? 512 : undefined);
        budgetStatus.textContent = `Approx. ${plan.promptTokens} prompt tokens · up to ${plan.maxTokens} reply tokens` +
          (plan.dropped ? ' · older messages omitted' : '');
        const stream = await engine.chat.completions.create({
          messages: plan.messages, stream: true, temperature: 0.2, max_tokens: plan.maxTokens
        });
        for await (const chunk of stream) {
          answer += chunk.choices[0]?.delta?.content || '';
          if (chunk.choices[0]?.finish_reason === 'length') truncated = true;
          body.textContent = answer;
          body.className = 'chat-text';
          messages.scrollTop = messages.scrollHeight;
        }
        break;
      } catch (error) {
        const kind = failureKind(error);
        if (attempt || answer || String(error.message).startsWith('This message is too long')) throw error;
        if (kind === 'context') {
          budgetStatus.textContent = 'Retrying with only your latest message and a shorter reply…';
        } else if (kind === 'gpu') {
          budgetStatus.textContent = 'Restarting the local model and retrying once…';
          worker?.terminate();
          worker = null;
          engine = null;
          engine = await startEngine();
        } else { throw error; }
      }
    }
    if (answer) {
      conversation.push({ role: 'assistant', content: answer });
      body.className = '';
      renderAnswer(body, answer);
      if (truncated) {
        const notice = document.createElement('p');
        notice.className = 'chat-text';
        notice.textContent = 'Reply reached its token limit. Ask the assistant to continue.';
        body.append(notice);
      }
    } else {
      body.textContent = 'No response generated.';
      conversation.pop();
    }
  } catch (error) {
    const kind = failureKind(error);
    const hint = kind === 'gpu' ? 'The GPU could not finish the request. Close other GPU-heavy tabs and reload the model.' :
      kind === 'context' ? 'Try a shorter prompt or start a new chat.' : 'Try again or reload the model.';
    const detail = `${hint} (${error.message || 'Unknown error'})`;
    if (answer) {
      conversation.push({ role: 'assistant', content: answer });
      renderAnswer(body, answer);
      const notice = document.createElement('p');
      notice.className = 'chat-text';
      notice.textContent = `Reply interrupted. ${detail}`;
      body.append(notice);
    } else {
      conversation.pop();
      body.textContent = detail;
      input.value = text;
    }
    budgetStatus.textContent = 'Generation stopped.';
    if (!engine) {
      worker?.terminate();
      worker = null;
      state.textContent = 'Model unavailable';
    }
  } finally {
    busy = false;
    updateControls();
    input.focus();
  }
});

stop.addEventListener('click', () => engine?.interruptGenerate());
clear.addEventListener('click', () => {
  conversation = [];
  showEmpty();
});

// Check only local cache metadata. Model downloads begin on an explicit click.
async function checkSavedModel() {
  remove.hidden = true;
  if (!('caches' in window) || !(await caches.has(runtimeCache))) return;
  const selected = modelSelect.value;
  const webllm = await import('./vendor/web-llm.js');
  const saved = await webllm.hasModelInCache(selected);
  if (selected !== modelSelect.value || busy || engine) return;
  state.textContent = saved ? 'Model saved' : 'Model not loaded';
  progress.textContent = saved ? 'Select Load local model to start, including offline.' : '';
  remove.hidden = !saved;
}

modelSelect.addEventListener('change', () => {
  conversation = [];
  showEmpty();
  state.textContent = 'Model not loaded';
  progress.textContent = '';
  checkSavedModel().catch(() => {});
});

if (!navigator.gpu) {
  load.disabled = true;
  state.textContent = 'WebGPU unavailable';
  progress.textContent = 'Use a WebGPU-capable browser and device to run local AI.';
} else { checkSavedModel().catch(() => {}); }
