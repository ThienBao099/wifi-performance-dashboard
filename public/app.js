const form = document.querySelector('#test-form');
const button = document.querySelector('#run');
const status = document.querySelector('#status');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  button.disabled = true;
  status.textContent = 'Testing download…';
  try {
    const response = await fetch('/api/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: document.querySelector('#url').value })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    document.querySelector('#speed').textContent = result.mbps.toFixed(2);
    document.querySelector('#response').textContent = result.firstResponseMs;
    document.querySelector('#size').textContent = (result.bytes / (1024 * 1024)).toFixed(2);
    status.textContent = `Test completed in ${(result.elapsedMs / 1000).toFixed(2)} seconds.`;
  } catch (error) {
    status.textContent = `Test failed: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});
