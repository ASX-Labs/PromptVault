<div align="center">

<img src="icons/icon128.png" alt="PromptVault" width="80">

# PromptVault

### AI Prompt Library Chrome Extension

**Save, organize, and instantly insert prompts into any AI platform. Sync across devices with one click.**

[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Available-black?style=for-the-badge&logo=googlechrome&logoColor=white)](https://chrome.google.com/webstore)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-black?style=for-the-badge&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/)
[![License: MIT](https://img.shields.io/badge/License-MIT-black?style=for-the-badge)](LICENSE)
[![Version](https://img.shields.io/badge/Version-1.0.0-black?style=for-the-badge)](manifest.json)

</div>

---

## 🚀 What It Does

You find great prompts everywhere — blog posts, Twitter threads, docs, Reddit — but have no quick way to save and reuse them inside AI platforms.

PromptVault solves this:

- **Right-click any selected text** → Save to PromptVault
- **Open the vault** inside any AI platform → Click to insert
- **Sync across devices** via Chrome Sync Storage — no account needed

---

## 🌐 Supported AI Platforms

| Platform | URL |
|---|---|
| 🤖 ChatGPT | chat.openai.com / chatgpt.com |
| 🧠 Claude | claude.ai |
| ♊ Gemini | gemini.google.com |
| 🔍 Perplexity | perplexity.ai |
| 𝕏 Grok | grok.x.com |
| 🌊 DeepSeek | chat.deepseek.com |

---

## ✨ Features

- ✦ **Right-click context menu** — save any selected text as a prompt
- ✦ **Extension popup** — save, search, and insert prompts
- ✦ **Collections** — organize prompts into custom collections
- ✦ **Tags** — add tags for fine-grained organization
- ✦ **Instant search** — find any prompt by text, title, or tag
- ✦ **One-click insert** — click a prompt to inject it into any AI platform's input
- ✦ **In-page overlay** — press `Alt + V` to browse your vault without leaving the AI site
- ✦ **Import / Export** — backup and share prompts as JSON
- ✦ **Cross-device sync** — Chrome Sync Storage keeps your vault everywhere
- ✦ **100% local** — no external APIs, no servers, no tracking

---

## 📁 Project Structure

```
PromptVault/
├── manifest.json                 # Manifest V3 config
├── background/
│   └── service_worker.js         # Context menu, storage, messaging
├── content/
│   └── injector.js               # AI platform injection + vault overlay
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js                  # Main popup UI
├── options/
│   ├── options.html
│   ├── options.css
│   └── options.js                # Full settings page
├── styles/
│   └── injector.css              # Vault overlay styles
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

---

## 🛠️ Local Installation (Developer Mode)

1. Clone this repo:
   ```bash
   git clone https://github.com/ASX-Labs/PromptVault.git
   ```

2. Open Chrome and go to:
   ```
   chrome://extensions
   ```

3. Enable **Developer mode** (top-right toggle)

4. Click **Load unpacked** → select the `PromptVault` folder

5. Navigate to any supported AI site and start using your vault

---

## ⚙️ How to Use

### Save a Prompt
- **From any webpage:** Select text → Right-click → "Save to PromptVault"
- **From the popup:** Click the extension icon → type/paste → Save

### Insert a Prompt
- **From the popup:** Click any saved prompt to insert it into the active AI site
- **From the overlay:** Press `Alt + V` on any AI site → search → click to insert

### Organize
- Create custom collections in the Settings page
- Add comma-separated tags when saving
- Filter by collection or search by text/tag

### Import / Export
- Export all prompts as JSON from the popup or settings page
- Import a JSON file to merge prompts into your vault

---

## 🔒 Privacy

- ✅ All data stored in **Chrome Sync Storage** — syncs via your Google account
- ✅ **No external API calls** — everything runs locally
- ✅ **No account** required beyond Chrome sign-in for sync
- ✅ **No tracking**, analytics, or data collection

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Made with ✦ by ASX Labs

**[Report a Bug](https://github.com/ASX-Labs/PromptVault/issues) · [Request a Feature](https://github.com/ASX-Labs/PromptVault/issues)**

</div>
