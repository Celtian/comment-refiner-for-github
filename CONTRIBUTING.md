# 🤝 Contributing to Comment Refiner for GitHub

First off, thank you for considering contributing to **Comment Refiner for GitHub**! It's people like you that make the open-source community such an amazing place to learn, inspire, and create.

---

## 🏗️ Development Setup

1. **Fork** the repository and clone it to your machine.
2. **Install Dependencies:**
   ```bash
   npm install
   ```
3. **Run in Development Mode:**
   ```bash
   npm run dev
   ```
   *This uses Vite to watch for changes and rebuild the extension instantly.*
4. **Load the Extension:**
   - In Chrome, go to `chrome://extensions`.
   - Click "Load unpacked" and select the `dist` folder.

---

## 📜 Contribution Rules

### 🎨 Coding Standards
- We use **TypeScript** in strict mode—no `any` without a very good reason!
- We use **Prettier** for formatting. Run `npm run format` before committing.
- Styles should follow the **BEM (Block Element Modifier)** methodology for consistency with the rest of the UI.

### 💖 Using Gitmojis
We love using [gitmojis](https://gitmoji.dev/) in our commit messages! It makes the history colorful and easy to read.
- ✨ `:sparkles:` for new features.
- 🐛 `:bug:` for bug fixes.
- 🎨 `:art:` for UI/CSS changes.
- 📝 `:memo:` for documentation.

---

## 🚀 How to Submit a Change

1. Create a branch for your fix/feature: `git checkout -b feature/sparkly-thing`.
2. Make your changes and verify with `npm run build`.
3. Commit with a clear description and gitmoji: `git commit -m "✨ add sparkles to the vibe check"`.
4. Push to your fork and submit a **Pull Request**.

---

## 💬 Community

If you have questions or want to discuss a new idea, feel free to open an **Issue**!

Thank you for helping us make GitHub communication better for everyone! 💖
