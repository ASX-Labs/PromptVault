# Privacy Policy — PromptVault

**Last updated:** June 29, 2026

## Overview

PromptVault is a Chrome extension that saves, organizes, and inserts text prompts into AI chatbot input fields. This privacy policy explains how PromptVault handles user data.

## Data Collection

PromptVault does **not** collect, transmit, or share any user data. Specifically:

- **No personal information** is collected (name, email, address, etc.)
- **No browsing history** is collected or tracked
- **No analytics or telemetry** data is sent anywhere
- **No cookies** are set or read
- **No external API calls** are made
- **No remote servers** are contacted

## Data Storage

All data created by the user (saved prompts, collections, tags, and preferences) is stored exclusively in **Chrome's built-in sync storage API** (`chrome.storage.sync`). This data:

- Lives entirely within the user's Chrome browser profile
- Syncs across the user's devices only if they are signed into Chrome with the same Google account
- Is managed by Google's Chrome Sync infrastructure, not by PromptVault
- Is never accessible to the developer or any third party

## Data Usage

User-saved prompts are used solely to:

1. Display them in the extension popup and settings page
2. Insert them into AI chatbot input fields when the user clicks a prompt
3. Sync them across the user's own devices via Chrome sync storage

No data is used for advertising, analytics, profiling, or any purpose beyond the extension's core functionality.

## Third-Party Services

PromptVault does not integrate with, send data to, or receive data from any third-party services, APIs, or servers.

## Permissions

| Permission | Purpose |
|---|---|
| `storage` | Store and sync user-saved prompts, collections, and preferences |
| `activeTab` | Insert saved prompts into the active tab's input field |
| `contextMenus` | Add "Save to PromptVault" to the right-click menu |
| `scripting` | Inject content scripts to detect input fields on AI chatbot sites |
| Host permissions | Run content scripts on supported AI chatbot websites |

## Changes to This Policy

Any changes to this privacy policy will be posted on this page with an updated date.

## Contact

For questions about this privacy policy, open an issue at:
https://github.com/ASX-Labs/PromptVault/issues
