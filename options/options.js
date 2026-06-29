const $ = (s) => document.querySelector(s);

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  loadCollections();
  loadLibrary();
  bindEvents();
});

function initTabs() {
  document.querySelectorAll('.nav-item').forEach((item) => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      item.classList.add('active');
      $(`#tab-${item.dataset.tab}`).classList.add('active');
    });
  });
}

function bindEvents() {
  $('#add-collection-btn').addEventListener('click', addCollection);
  $('#new-collection').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addCollection();
  });

  $('#export-btn').addEventListener('click', exportData);
  $('#import-btn').addEventListener('click', () => $('#import-file').click());
  $('#import-file').addEventListener('change', importData);
  $('#clear-btn').addEventListener('click', clearAll);

  $('#lib-search').addEventListener('input', debounce(loadLibrary, 200));
  $('#lib-filter').addEventListener('change', loadLibrary);
}

function send(msg) {
  return new Promise((resolve) => chrome.runtime.sendMessage(msg, resolve));
}

async function loadCollections() {
  const res = await send({ type: 'GET_PROMPTS', filter: {} });
  const collections = res.collections || [];
  const prompts = res.prompts || [];

  const list = $('#collections-list');
  list.innerHTML = collections.map((c) => {
    const count = prompts.filter((p) => p.collection === c).length;
    const isGeneral = c === 'General';
    return `
      <div class="collection-row">
        <span>
          <span class="collection-name">${esc(c)}</span>
          <span class="collection-count">${count} prompt${count !== 1 ? 's' : ''}</span>
        </span>
        ${isGeneral ? '' : `<button class="collection-delete" data-name="${esc(c)}" title="Delete">✕</button>`}
      </div>`;
  }).join('');

  list.querySelectorAll('.collection-delete').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await send({ type: 'DELETE_COLLECTION', name: btn.dataset.name });
      loadCollections();
      loadLibrary();
      showToast('Collection deleted');
    });
  });

  const filterSelect = $('#lib-filter');
  const current = filterSelect.value;
  filterSelect.innerHTML = '<option value="All">All</option>' +
    collections.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
  filterSelect.value = current || 'All';
}

async function addCollection() {
  const input = $('#new-collection');
  const name = input.value.trim();
  if (!name) return;
  await send({ type: 'ADD_COLLECTION', name });
  input.value = '';
  loadCollections();
  showToast('Collection added');
}

async function loadLibrary() {
  const filter = {
    search: $('#lib-search').value.trim(),
    collection: $('#lib-filter').value
  };

  const res = await send({ type: 'GET_PROMPTS', filter });
  const prompts = res.prompts || [];
  const list = $('#library-list');

  $('#lib-count').textContent = `${prompts.length} prompt${prompts.length !== 1 ? 's' : ''}`;

  if (!prompts.length) {
    list.innerHTML = '<div class="lib-empty">No prompts found.</div>';
    return;
  }

  list.innerHTML = prompts.map((p) => {
    const date = new Date(p.createdAt).toLocaleDateString();
    const tags = (p.tags || []).map((t) => `<span class="lib-badge lib-badge-tag">${esc(t)}</span>`).join('');
    return `
      <div class="lib-card" data-id="${p.id}">
        <div class="lib-card-header">
          <span class="lib-card-title">${esc(p.title)}</span>
          <div class="lib-card-actions">
            <button class="lib-action-btn copy-btn" title="Copy">📋</button>
            <button class="lib-action-btn delete delete-btn" title="Delete">✕</button>
          </div>
        </div>
        <div class="lib-card-text">${esc(p.text)}</div>
        <div class="lib-card-meta">
          <span class="lib-badge lib-badge-collection">${esc(p.collection)}</span>
          ${tags}
          <span class="lib-badge lib-badge-date">${date}</span>
        </div>
      </div>`;
  }).join('');

  list.querySelectorAll('.lib-card').forEach((card) => {
    const id = parseInt(card.dataset.id);

    card.querySelector('.copy-btn').addEventListener('click', async () => {
      const p = prompts.find((x) => x.id === id);
      if (p) {
        await navigator.clipboard.writeText(p.text);
        showToast('Copied to clipboard');
      }
    });

    card.querySelector('.delete-btn').addEventListener('click', async () => {
      await send({ type: 'DELETE_PROMPT', id });
      loadLibrary();
      loadCollections();
      showToast('Prompt deleted');
    });
  });
}

async function exportData() {
  const data = await send({ type: 'EXPORT_PROMPTS' });
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `promptvault_export_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Data exported');
}

function importData(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      const res = await send({ type: 'IMPORT_PROMPTS', data });
      showToast(`Imported ${res.imported} prompts`);
      loadLibrary();
      loadCollections();
    } catch {
      showToast('Invalid JSON file');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

async function clearAll() {
  if (!confirm('Are you sure you want to delete all prompts and collections? This cannot be undone.')) return;
  await send({ type: 'CLEAR_ALL' });
  loadLibrary();
  loadCollections();
  showToast('All data cleared');
}

function showToast(text) {
  const existing = document.querySelector('.options-toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.className = 'options-toast';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}

function esc(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
