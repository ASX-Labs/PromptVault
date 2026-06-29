const SITE_SELECTORS = {
  'chat.openai.com': { input: '#prompt-textarea, div[contenteditable="true"][id="prompt-textarea"]' },
  'chatgpt.com':     { input: '#prompt-textarea, div[contenteditable="true"][id="prompt-textarea"]' },
  'claude.ai':       { input: 'div.ProseMirror[contenteditable="true"]' },
  'gemini.google.com': { input: 'div.ql-editor[contenteditable="true"], rich-textarea .ql-editor' },
  'perplexity.ai':   { input: 'textarea[placeholder], div[contenteditable="true"]' },
  'www.perplexity.ai': { input: 'textarea[placeholder], div[contenteditable="true"]' },
  'grok.x.com':      { input: 'textarea' },
  'chat.deepseek.com': { input: 'textarea, div[contenteditable="true"]' }
};

const site = SITE_SELECTORS[location.hostname];
let overlayOpen = false;
let overlayEl = null;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'INSERT_PROMPT') {
    insertIntoInput(msg.text);
    sendResponse({ success: true });
  }
  if (msg.type === 'TOGGLE_VAULT_OVERLAY') {
    toggleOverlay();
    sendResponse({ success: true });
  }
});

function findInput() {
  if (!site) return null;
  return document.querySelector(site.input);
}

function insertIntoInput(text) {
  const el = findInput();
  if (!el) return;

  if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
    const nativeSetter = Object.getOwnPropertyDescriptor(
      el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
      'value'
    ).set;
    nativeSetter.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    el.focus();
    el.innerHTML = '';
    const p = document.createElement('p');
    p.textContent = text;
    el.appendChild(p);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  el.focus();
}

function toggleOverlay() {
  if (overlayOpen) {
    closeOverlay();
  } else {
    openOverlay();
  }
}

function openOverlay() {
  if (overlayEl) overlayEl.remove();

  overlayEl = document.createElement('div');
  overlayEl.id = 'promptvault-overlay';
  overlayEl.innerHTML = `
    <div class="pv-overlay-backdrop"></div>
    <div class="pv-overlay-panel">
      <div class="pv-header">
        <span class="pv-logo">✦ PromptVault</span>
        <button class="pv-close" id="pv-close">✕</button>
      </div>
      <div class="pv-search-row">
        <input type="text" id="pv-search" placeholder="Search prompts..." class="pv-input">
        <select id="pv-filter" class="pv-select">
          <option value="All">All</option>
        </select>
      </div>
      <div class="pv-list" id="pv-list"></div>
    </div>
  `;

  document.body.appendChild(overlayEl);
  overlayOpen = true;

  overlayEl.querySelector('.pv-overlay-backdrop').addEventListener('click', closeOverlay);
  overlayEl.querySelector('#pv-close').addEventListener('click', closeOverlay);
  overlayEl.querySelector('#pv-search').addEventListener('input', debounce(loadOverlayPrompts, 200));
  overlayEl.querySelector('#pv-filter').addEventListener('change', loadOverlayPrompts);

  loadOverlayCollections();
  loadOverlayPrompts();
  overlayEl.querySelector('#pv-search').focus();
}

function closeOverlay() {
  if (overlayEl) {
    overlayEl.remove();
    overlayEl = null;
  }
  overlayOpen = false;
}

function loadOverlayCollections() {
  chrome.runtime.sendMessage({ type: 'GET_COLLECTIONS' }, (res) => {
    if (!res) return;
    const select = overlayEl?.querySelector('#pv-filter');
    if (!select) return;
    select.innerHTML = '<option value="All">All</option>' +
      (res.collections || []).map((c) => `<option value="${escHtml(c)}">${escHtml(c)}</option>`).join('');
  });
}

function loadOverlayPrompts() {
  const search = overlayEl?.querySelector('#pv-search')?.value.trim() || '';
  const collection = overlayEl?.querySelector('#pv-filter')?.value || 'All';

  chrome.runtime.sendMessage({ type: 'GET_PROMPTS', filter: { search, collection } }, (res) => {
    if (!res) return;
    const list = overlayEl?.querySelector('#pv-list');
    if (!list) return;

    const prompts = res.prompts || [];
    if (!prompts.length) {
      list.innerHTML = '<div class="pv-empty">No prompts found</div>';
      return;
    }

    list.innerHTML = prompts.map((p) => `
      <div class="pv-item" data-id="${p.id}">
        <div class="pv-item-title">${escHtml(p.title)}</div>
        <div class="pv-item-text">${escHtml(p.text)}</div>
        <div class="pv-item-meta">
          <span class="pv-item-collection">${escHtml(p.collection)}</span>
          ${(p.tags || []).map((t) => `<span class="pv-item-tag">${escHtml(t)}</span>`).join('')}
        </div>
      </div>
    `).join('');

    list.querySelectorAll('.pv-item').forEach((item) => {
      item.addEventListener('click', () => {
        const id = parseInt(item.dataset.id);
        const p = prompts.find((x) => x.id === id);
        if (p) {
          insertIntoInput(p.text);
          chrome.runtime.sendMessage({
            type: 'UPDATE_PROMPT',
            id,
            data: { usedCount: (p.usedCount || 0) + 1, lastUsed: Date.now() }
          });
          closeOverlay();
        }
      });
    });
  });
}

function escHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
