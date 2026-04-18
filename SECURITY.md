# 🛡️ Security Policy

## Supported Versions

We actively provide security updates for the following versions of **Comment Refiner for GitHub**:

| Version | Supported          |
| ------- | ------------------ |
| 1.x.x   | ✅ Yes              |

---

## 🔑 API Key Safety

**Comment Refiner for GitHub** is built with a serverless architecture to maximize your privacy.
- Your API keys are stored **locally** in your browser's `chrome.storage.local`.
- They are NEVER sent to any middleman server—only directly to `generativelanguage.googleapis.com` or `api.anthropic.com`.
- **Warning:** Never hardcode your API keys in the source code or share your `dist` folder if you have side-loaded the extension with keys already set (though storage is usually separate from the build).

---

## 🚨 Reporting a Vulnerability

If you've discovered a security vulnerability in this project, please report it privately rather than opening a public issue.

1. **Email:** Please send an email to [security@celtian.eu](mailto:security@celtian.eu). (Replace with your actual contact method if preferred).
2. **Timeline:** You can expect an acknowledgment of your report within 24-48 hours.
3. **Disclosure:** We follow responsible disclosure patterns and will work with you to fix the issue before it's made public.

Thank you for helping keep our users safe! 💖
