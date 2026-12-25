import { calculateMbps, toMebibytes } from './metrics.js';

const button = document.querySelector('#run');
const status = document.querySelector('#status');
const history = [];
let testing = false;

function updateConnection() {
  const online = navigator.onLine;
  document.querySelector('#connection-state').textContent = online ? 'Browser online' : 'Browser offline';
  document.querySelector('.connection-pill').classList.toggle('offline', !online);
  button.disabled = testing || !online;
  if (!testing) status.textContent = online ? 'Ready to test' : 'Connect to the internet to run a test';
}

// Keep recent results in memory so the visitor can compare tests in this session.
function renderHistory() {
  const container = document.querySelector('#history');
  container.replaceChildren();
  const bars = document.createElement('div');
  bars.className = 'history-bars';
  const maximum = Math.max(...history.map(item => item.speed), 1);
  for (const item of history) {
    const row = document.createElement('div');
    row.className = 'history-row';
    const time = document.createElement('span');
    time.textContent = item.time;
    const track = document.createElement('div');
    track.className = 'history-track';
    track.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('div');
    fill.className = 'history-fill';
    fill.style.width = `${item.speed / maximum * 100}%`;
    track.append(fill);
    const value = document.createElement('b');
    value.textContent = `${item.speed.toFixed(2)} Mbps`;
    row.append(time, track, value);
    bars.append(row);
  }
  container.append(bars);
}

button.addEventListener('click', async () => {
  testing = true;
  button.disabled = true;
  button.querySelector('span').textContent = 'Testing…';
  status.textContent = 'Downloading test sample…';
  try {
    // A unique query prevents browser cache hits from inflating the result.
    const sample = new URL('./public/sample.bin', document.baseURI);
    sample.searchParams.set('test', `${Date.now()}-${Math.random()}`);
    const started = performance.now();
    const response = await fetch(sample, { cache: 'no-store', signal: AbortSignal.timeout(30000) });
    const responseMs = performance.now() - started;
    if (!response.ok) throw new Error(`Server returned HTTP ${response.status}.`);
    const data = await response.arrayBuffer();
    const elapsedMs = performance.now() - started;
    if (!data.byteLength) throw new Error('The test file was empty.');

    const speed = calculateMbps(data.byteLength, elapsedMs);
    document.querySelector('#speed').textContent = speed.toFixed(2);
    document.querySelector('#response').textContent = Math.round(responseMs);
    document.querySelector('#size').textContent = toMebibytes(data.byteLength).toFixed(2);
    history.unshift({ speed, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
    history.splice(8);
    renderHistory();
    status.textContent = `Completed in ${(elapsedMs / 1000).toFixed(2)}s`;
  } catch (error) {
    status.textContent = `Test failed: ${error.message}`;
  } finally {
    testing = false;
    button.disabled = !navigator.onLine;
    button.querySelector('span').textContent = 'Run speed test';
  }
});

window.addEventListener('online', updateConnection);
window.addEventListener('offline', updateConnection);
updateConnection();

// Highlight the section currently visible in the page.
function updateNavigation() {
  const workspace = document.querySelector('#workspace');
  const reader = document.querySelector('#lecture-reader');
  const assistant = document.querySelector('#assistant');
  const threshold = window.innerHeight * 0.4;
  const section = !assistant.hidden ? 'assistant' :
    reader.getBoundingClientRect().top < threshold ? 'lecture-reader' :
    workspace.getBoundingClientRect().top < threshold ? 'workspace' : 'overview';
  document.querySelectorAll('.nav-link').forEach(link => {
    const active = link.hash === `#${section}`;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  document.querySelector('.breadcrumb b').textContent =
    { overview: 'Overview', workspace: 'Offline workspace', 'lecture-reader': 'Lecture reader', assistant: 'AI assistant' }[section];
}
window.addEventListener('scroll', updateNavigation, { passive: true });
window.addEventListener('resize', updateNavigation);
window.addEventListener('assistant-visibility', updateNavigation);
updateNavigation();
