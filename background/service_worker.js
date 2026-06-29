const DEFAULT_COLLECTIONS = ['General', 'Coding', 'Writing', 'Business', 'Creative'];

chrome.runtime.onInstalled.addListener((details) => {
  chrome.contextMenus.create({
    id: 'save-to-vault',
    title: 'Save to PromptVault',
    contexts: ['selection']
  });

  if (details.reason === 'install') {
    chrome.storage.sync.get('vault', (res) => {
      if (!res.vault) {
        chrome.storage.sync.set({
          vault: {
            prompts: [],
            collections: DEFAULT_COLLECTIONS,
            nextId: 1
          }
        });
      }
    });
  }
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'save-to-vault' && info.selectionText) {
    savePrompt({
      text: info.selectionText.trim(),
      source: tab.url || '',
      title: '',
      collection: 'General',
      tags: []
    });
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  switch (msg.type) {
    case 'SAVE_PROMPT':
      savePrompt(msg.data).then(sendResponse);
      return true;

    case 'GET_PROMPTS':
      getPrompts(msg.filter).then(sendResponse);
      return true;

    case 'UPDATE_PROMPT':
      updatePrompt(msg.id, msg.data).then(sendResponse);
      return true;

    case 'DELETE_PROMPT':
      deletePrompt(msg.id).then(sendResponse);
      return true;

    case 'GET_COLLECTIONS':
      getCollections().then(sendResponse);
      return true;

    case 'ADD_COLLECTION':
      addCollection(msg.name).then(sendResponse);
      return true;

    case 'DELETE_COLLECTION':
      deleteCollection(msg.name).then(sendResponse);
      return true;

    case 'IMPORT_PROMPTS':
      importPrompts(msg.data).then(sendResponse);
      return true;

    case 'EXPORT_PROMPTS':
      exportPrompts().then(sendResponse);
      return true;

    case 'CLEAR_ALL':
      clearAll().then(sendResponse);
      return true;
  }
});

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === 'open-vault') {
    chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_VAULT_OVERLAY' });
  }
});

function getVault() {
  return new Promise((resolve) => {
    chrome.storage.sync.get('vault', (res) => {
      resolve(res.vault || { prompts: [], collections: DEFAULT_COLLECTIONS, nextId: 1 });
    });
  });
}

function setVault(vault) {
  return new Promise((resolve) => {
    chrome.storage.sync.set({ vault }, resolve);
  });
}

async function savePrompt(data) {
  const vault = await getVault();
  const prompt = {
    id: vault.nextId++,
    text: data.text,
    title: data.title || data.text.slice(0, 60),
    collection: data.collection || 'General',
    tags: data.tags || [],
    source: data.source || '',
    createdAt: Date.now(),
    usedCount: 0,
    lastUsed: null
  };
  vault.prompts.unshift(prompt);

  if (getByteSizeEstimate(vault) > 100000) {
    vault.prompts = vault.prompts.slice(0, 200);
  }

  await setVault(vault);
  notifyUpdate();
  return { success: true, prompt };
}

async function getPrompts(filter) {
  const vault = await getVault();
  let prompts = vault.prompts;

  if (filter) {
    if (filter.collection && filter.collection !== 'All') {
      prompts = prompts.filter((p) => p.collection === filter.collection);
    }
    if (filter.search) {
      const q = filter.search.toLowerCase();
      prompts = prompts.filter((p) =>
        p.text.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    if (filter.tag) {
      prompts = prompts.filter((p) => p.tags.includes(filter.tag));
    }
  }

  return { prompts, collections: vault.collections };
}

async function updatePrompt(id, data) {
  const vault = await getVault();
  const idx = vault.prompts.findIndex((p) => p.id === id);
  if (idx === -1) return { success: false };
  Object.assign(vault.prompts[idx], data);
  await setVault(vault);
  notifyUpdate();
  return { success: true };
}

async function deletePrompt(id) {
  const vault = await getVault();
  vault.prompts = vault.prompts.filter((p) => p.id !== id);
  await setVault(vault);
  notifyUpdate();
  return { success: true };
}

async function getCollections() {
  const vault = await getVault();
  return { collections: vault.collections };
}

async function addCollection(name) {
  const vault = await getVault();
  if (!vault.collections.includes(name)) {
    vault.collections.push(name);
    await setVault(vault);
  }
  return { success: true, collections: vault.collections };
}

async function deleteCollection(name) {
  if (name === 'General') return { success: false, error: 'Cannot delete General' };
  const vault = await getVault();
  vault.collections = vault.collections.filter((c) => c !== name);
  vault.prompts.forEach((p) => {
    if (p.collection === name) p.collection = 'General';
  });
  await setVault(vault);
  notifyUpdate();
  return { success: true };
}

async function importPrompts(data) {
  const vault = await getVault();
  let imported = 0;
  for (const p of data.prompts || []) {
    vault.prompts.unshift({
      id: vault.nextId++,
      text: p.text || '',
      title: p.title || p.text.slice(0, 60),
      collection: p.collection || 'General',
      tags: p.tags || [],
      source: p.source || '',
      createdAt: p.createdAt || Date.now(),
      usedCount: 0,
      lastUsed: null
    });
    imported++;
  }
  for (const c of data.collections || []) {
    if (!vault.collections.includes(c)) vault.collections.push(c);
  }
  await setVault(vault);
  notifyUpdate();
  return { success: true, imported };
}

async function exportPrompts() {
  const vault = await getVault();
  return {
    prompts: vault.prompts,
    collections: vault.collections,
    exportedAt: new Date().toISOString()
  };
}

async function clearAll() {
  await setVault({ prompts: [], collections: DEFAULT_COLLECTIONS, nextId: 1 });
  notifyUpdate();
  return { success: true };
}

function notifyUpdate() {
  chrome.runtime.sendMessage({ type: 'VAULT_UPDATED' }).catch(() => {});
}

function getByteSizeEstimate(obj) {
  return new Blob([JSON.stringify(obj)]).size;
}
