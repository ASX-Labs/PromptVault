const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

let allCollections = [];

document.addEventListener('DOMContentLoaded', () => {
  loadCollections();
  loadPrompts();
  bindEvents();
});

function bindEvents() {
  $('#save-btn').addEventListener('click', savePrompt);
  $('#search-input').addEventListener('input', debounce(loadPrompts, 200));
  $('#filter-collection').addEventListener('change', loadPrompts);
  $('#btn-export').addEventListener('click', exportPrompts);
  $('#btn-import').addEventListener('click', () => $('#import-file').click());
  $('#import-file').addEventListener('change', importPrompts);
  $('#btn-options').addEventListener('click', () => chrome.runtime.openOptionsPage());

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'VAULT_UPDATED') {
      loadPrompts();
      loadCollections();
    }
  });
}

async function loadCollections() {
  const res = await send({ type: 'GET_COLLECTIONS' });
  allCollections = res.collections || [];

  const saveSelect = $('#prompt-collection');
  const filterSelect = $('#filter-collection');

  saveSelect.innerHTML = allCollections.map((c) =>
    `<option value="${esc(c)}">${esc(c)}</option>`
  ).join('');

  filterSelect.innerHTML = '<option value="All">All</option>' +
    allCollections.map((c) =>
      `<option value="${esc(c)}">${esc(c)}</option>`
    ).join('');
}

async function loadPrompts() {
  const filter = {
    search: $('#search-input').value.trim(),
    collection: $('#filter-collection').value
  };

  const res = await send({ type: 'GET_PROMPTS', filter });
  const prompts = res.prompts || [];

  const list = $('#prompt-list');
  if (!prompts.length) {
    list.innerHTML = '<div class="empty-state">No prompts saved yet.<br>Select text on any page → right-click → Save to PromptVault</div>';
  } else {
    list.innerHTML = prompts.map((p) => renderCard(p)).join('');
    list.querySelectorAll('.prompt-card').forEach((card) => {
      const id = parseInt(card.dataset.id);
      card.querySelector('.copy-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        copyPrompt(id, prompts);
      });
      card.querySelector('.delete-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        deletePrompt(id);
      });
      card.addEventListener('click', () => insertPrompt(id, prompts));
    });
  }

  const totalUsed = prompts.reduce((s, p) => s + (p.usedCount || 0), 0);
  $('#stat-total').textContent = prompts.length;
  $('#stat-collections').textContent = allCollections.length;
  $('#stat-used').textContent = totalUsed;
}

function renderCard(p) {
  const tags = (p.tags || []).map((t) => `<span class="prompt-tag">${esc(t)}</span>`).join('');
  return `
    <div class="prompt-card" data-id="${p.id}">
      <div class="prompt-card-header">
        <span class="prompt-card-title">${esc(p.title)}</span>
        <div class="prompt-card-actions">
          <button class="card-action-btn copy-btn" title="Copy">📋</button>
          <button class="card-action-btn delete delete-btn" title="Delete">✕</button>
        </div>
      </div>
      <div class="prompt-card-text">${esc(p.text)}</div>
      <div class="prompt-card-meta">
        <span class="prompt-collection-badge">${esc(p.collection)}</span>
        ${tags}
      </div>
    </div>`;
}

async function savePrompt() {
  const text = $('#prompt-input').value.trim();
  if (!text) return;

  const tagsRaw = $('#prompt-tags').value.trim();
  const tags = tagsRaw ? tagsRaw.split(',').map((t) => t.trim()).filter(Boolean) : [];

  await send({
    type: 'SAVE_PROMPT',
    data: {
      text,
      title: $('#prompt-title').value.trim(),
      collection: $('#prompt-collection').value,
      tags,
      source: ''
    }
  });

  $('#prompt-input').value = '';
  $('#prompt-title').value = '';
  $('#prompt-tags').value = '';
  showToast('Prompt saved to vault');
  loadPrompts();
}

async function copyPrompt(id, prompts) {
  const p = prompts.find((x) => x.id === id);
  if (!p) return;
  await navigator.clipboard.writeText(p.text);
  await send({ type: 'UPDATE_PROMPT', id, data: { usedCount: (p.usedCount || 0) + 1, lastUsed: Date.now() } });
  showToast('Copied to clipboard');
}

async function insertPrompt(id, prompts) {
  const p = prompts.find((x) => x.id === id);
  if (!p) return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;

  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'INSERT_PROMPT', text: p.text });
    await send({ type: 'UPDATE_PROMPT', id, data: { usedCount: (p.usedCount || 0) + 1, lastUsed: Date.now() } });
    showToast('Inserted into input');
    window.close();
  } catch {
    await navigator.clipboard.writeText(p.text);
    showToast('Copied (not on AI site)');
  }
}

async function deletePrompt(id) {
  await send({ type: 'DELETE_PROMPT', id });
  loadPrompts();
  showToast('Prompt deleted');
}

async function exportPrompts() {
  const data = await send({ type: 'EXPORT_PROMPTS' });
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `promptvault_export_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Exported successfully');
}

function importPrompts(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      const res = await send({ type: 'IMPORT_PROMPTS', data });
      showToast(`Imported ${res.imported} prompts`);
      loadPrompts();
      loadCollections();
    } catch {
      showToast('Invalid JSON file');
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

function send(msg) {
  return new Promise((resolve) => chrome.runtime.sendMessage(msg, resolve));
}

function showToast(text) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2000);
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
