# 🚀 Deployment Guide: Comment Refiner for GitHub

This guide outlines how to build and deploy the Comment Refiner extension for both local use and production distribution. ✨

## 🛠️ 1. Prerequisites

Ensure you have the following installed:

- **Node.js**: (Version 24+ recommended)
- **npm**: (Included with Node.js)

## 📦 2. Prepare the Project

Before building, install the dependencies:

```bash
npm install
```

## 🧪 3. Local Development (Unpacked)

To test the extension locally with live-reloading:

1. Run the development server:
   ```bash
   npm run dev
   ```
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (top right toggle).
4. Click **Load unpacked** and select the `dist` folder created by Vite.
5. The extension will now be active on GitHub PR and Change pages.

## 🏗️ 4. Production Build

To create an optimized, production-ready build:

1. Run the build script:
   ```bash
   npm run build
   ```
2. This will generate a production-ready `dist/` folder. All TypeScript files are compiled and assets are minified.

## 🌐 5. Deployment / Distribution

### 📦 Option A: Manual Distribution (ZIP)

If you want to share the extension without publishing to the Store:

1. Create a ZIP of the `dist/` folder.
2. Share the ZIP.
3. Recipients can unzip and follow the **Local Development** steps to load the extension.

### 🏪 Option B: Chrome Web Store (Public Release)

1. **Prepare for Release**: Generate a ZIP file of the `dist/` folder contents.
2. **Developer Dashboard**: Go to the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole).
3. **New Item**: Click "New Item" and upload your ZIP file.
4. **Metadata**: Fill in the description, icons (provided in `public/icons`), and screenshots.
5. **Privacy**: Disclose that the extension requires `host_permissions` for Google/Anthropic APIs and GitHub.
6. **Submit for Review**: Once all fields are filled, submit the extension.

## ⚙️ 6. Configuration

Once the extension is installed:

1. Navigate to any GitHub Pull Request.
2. Click the **✨ Refine** button next to a comment textarea.
3. Click the **Settings (⚙️)** icon in the modal.
4. Paste your **Google Gemini API Key** or **Anthropic API Key**.
5. Save settings and start refining!
