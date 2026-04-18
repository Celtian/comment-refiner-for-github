<p align="center">
  <img src="./public/icons/icon128.png" width="128" alt="Logo" />
</p>

# ✨ Comment Refiner for GitHub

> 🚀 **Elevate your GitHub communication with AI-powered refinement.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Build-Vite-646CFF.svg)](https://vitejs.dev/)

**Comment Refiner for GitHub** is a sleek, serverless Chrome extension designed to help developers write better, more professional, and more constructive comments on GitHub Pull Requests. It uses the latest LLMs from Google Gemini and Anthropic Claude to suggest improvements in real-time.

---

## 🔥 Features

- 🪄 **Instant Refinement:** Click the "✨ Refine" button in any GitHub comment box to get a professional polish.
- 🎭 **Tone Selection:** Choose between **Professional**, **Kind**, or **Concise** adjustment.
- 💓 **Vibe Check:** Real-time sentiment analysis and politeness score (0-100%) for both original and refined text.
- ⚡ **Zero-Latency Streaming:** Watch the AI write your suggestion in real-time.
- 🛡️ **Serverless Architecture:** Calls Gemini and Anthropic APIs directly from your browser—no backend logs, no middleman.
- 🔄 **Smart Fallback:** If one model is busy or rate-limited, the extension automatically tries the next best candidate.
- 🌓 **Theme Aware:** Perfectly blends into GitHub's UI (supports both dark and light modes).

---

## 🛠️ Installation

### 1️⃣ Clone the repository
```bash
git clone https://github.com/Celtian/comment-refiner-for-github.git
cd comment-refiner-for-github
```

### 2️⃣ Install dependencies
```bash
npm install
```

### 3️⃣ Build the extension
```bash
npm run build
```

### 4️⃣ Load in Chrome
1. Open Chrome and navigate to `chrome://extensions/`.
2. Enable **"Developer mode"** (top right).
3. Click **"Load unpacked"** and select the `dist` folder in this project's directory.

---

## ⚙️ Configuration

To enable the AI features, you need to provide your own API keys. 

1. Click the **✨ Refine** button on any GitHub Pull Request.
2. Click the **⚙️ Settings** icon in the refinement modal.
3. Paste your keys:
   - 🔑 **Google Gemini:** Get it from [Google AI Studio](https://aistudio.google.com/app/apikey)
   - 🔑 **Anthropic Claude:** Get it from [Anthropic Console](https://console.anthropic.com/settings/keys)

---

## 🏗️ Tech Stack

- 🟦 **TypeScript:** Strong typing for reliable DOM manipulation.
- ⚡ **Vite:** Next-generation frontend tooling for blistering fast builds.
- 🧩 **CRXJS:** Modern Vite plugin for Vite-powered Chrome extensions.
- 🎨 **Vanilla CSS:** Custom BEM-styled components for GitHub interface harmony.
- 🤖 **Google Gemini & Anthropic Claude:** State-of-the-art LLMs.

---

## 🤝 Contributing

Contributions are welcome! If you have ideas for new tones or UI improvements:

1. Fork the repo.
2. Create a branch (`git checkout -b feature/amazing-feature`).
3. Commit your changes with **gitmojis** (`git commit -m "✨ add elite sparkle feature"`).
4. Push to the branch (`git push origin feature/amazing-feature`).
5. Open a Pull Request.

---

## 📄 License

🎨 Created with 💖 by [Celtian](https://github.com/Celtian) © 2026

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.
