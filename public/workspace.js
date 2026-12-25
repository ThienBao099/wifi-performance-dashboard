const form = document.querySelector('#note-form');
const title = document.querySelector('#note-title');
const note = document.querySelector('#note-text');
const files = document.querySelector('#files');
const list = document.querySelector('#saved-items');
const status = document.querySelector('#workspace-status');
let editingId = null;

// IndexedDB can store File objects alongside notes without sending them to a server.
const database = new Promise((resolve, reject) => {
  const request = indexedDB.open('wifi-offline-workspace', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('items', { keyPath: 'id' });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

async function storeItem(mode, operation) {
  const db = await database;
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('items', mode);
    const request = operation(transaction.objectStore('items'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error('Storage was interrupted.'));
  });
}

function report(message) {
  status.textContent = message;
}

function button(label, action) {
  const element = document.createElement('button');
  element.type = 'button';
  element.className = 'secondary';
  element.textContent = label;
  element.addEventListener('click', action);
  return element;
}

async function render() {
  const items = await storeItem('readonly', store => store.getAll());
  list.replaceChildren();
  if (!items.length) {
    const empty = document.createElement('p');
    empty.textContent = 'No saved items yet.';
    list.append(empty);
    return;
  }
  items.sort((a, b) => b.updated - a.updated);
  for (const item of items) {
    const card = document.createElement('article');
    const heading = document.createElement('h3');
    heading.textContent = item.title;
    const detail = document.createElement('p');
    detail.className = 'item-detail';
    detail.textContent = item.kind === 'note' ? item.text : `File · ${(item.file.size / 1024).toFixed(1)} KiB`;
    const actions = document.createElement('div');
    actions.className = 'item-actions';
    if (item.kind === 'note') {
      actions.append(button('Edit', () => {
        editingId = item.id;
        title.value = item.title;
        note.value = item.text;
        form.querySelector('button[type="submit"]').textContent = 'Update note';
        title.focus();
      }));
    } else {
      actions.append(button('Download', () => {
        const url = URL.createObjectURL(item.file);
        const link = document.createElement('a');
        link.href = url;
        link.download = item.title;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }));
    }
    actions.append(button('Delete', async () => {
      if (!confirm(`Delete “${item.title}” from this device?`)) return;
      try {
        await storeItem('readwrite', store => store.delete(item.id));
        if (editingId === item.id) resetForm();
        await render();
        report('Item deleted.');
      } catch (error) { report(`Could not delete: ${error.message}`); }
    }));
    card.append(heading, detail, actions);
    list.append(card);
  }
}

function resetForm() {
  editingId = null;
  form.reset();
  form.querySelector('button[type="submit"]').textContent = 'Save note';
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  try {
    await storeItem('readwrite', store => store.put({
      id: editingId || crypto.randomUUID(), kind: 'note',
      title: title.value.trim() || 'Untitled note', text: note.value, updated: Date.now()
    }));
    resetForm();
    await render();
    report('Note saved on this device.');
  } catch (error) { report(`Could not save: ${error.message}`); }
});

files.addEventListener('change', async () => {
  let saved = 0;
  try {
    for (const file of files.files) {
      if (file.size > 25 * 1024 * 1024) throw new Error('Each file must be 25 MiB or smaller.');
      await storeItem('readwrite', store => store.put({
        id: crypto.randomUUID(), kind: 'file', title: file.name, file, updated: Date.now()
      }));
      saved++;
    }
    report(`${saved} file(s) saved on this device.`);
  } catch (error) { report(`${saved} saved. ${error.message}`); }
  finally {
    files.value = '';
    await render().catch(error => report(`Could not read storage: ${error.message}`));
  }
});

render().catch(error => report(`Local storage unavailable: ${error.message}`));

const offlineState = document.querySelector('#offline-state');
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register(new URL('../sw.js?v=4', import.meta.url))
    .then(() => navigator.serviceWorker.ready)
    .then(() => { offlineState.textContent = 'Offline access ready'; })
    .catch(() => { offlineState.textContent = 'Offline access unavailable'; });
} else {
  offlineState.textContent = 'Offline access unavailable';
}
