# Privacy Policy for Comment Refiner for GitHub

**Effective Date:** April 21, 2026

At **Comment Refiner for GitHub**, we take your privacy seriously. This policy explains how our browser extension handles your data.

## 1. Data Collection and Usage

- **Personal Information:** We do NOT collect, store, or transmit any personally identifiable information (PII) to our own servers.
- **GitHub Content:** The extension reads the text you type into GitHub comment fields only when you explicitly trigger a "refinement" action. This text is sent directly to the AI provider you have configured (e.g., Google Gemini or Anthropic Claude).
- **API Keys:** Your API keys are stored locally on your device using `chrome.storage.local`. They are used solely to authenticate your requests to the respective AI providers.

## 2. Third-Party Services

Our extension interacts with the following third-party APIs:

- **Google Generative AI (Gemini):** If configured, text is sent to `generativelanguage.googleapis.com`. [Google's Privacy Policy](https://policies.google.com/privacy).
- **Anthropic (Claude):** If configured, text is sent to `api.anthropic.com`. [Anthropic's Privacy Policy](https://www.anthropic.com/privacy).
- **GitHub API:** Used to facilitate interactions within the GitHub interface. [GitHub's Privacy Policy](https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement).

## 3. Data Storage

All configuration settings and API keys are stored **locally** in your browser. We do not have access to this data.

## 4. Changes to This Policy

We may update this Privacy Policy from time to time. Any changes will be reflected by updating the "Effective Date" at the top of this page.

## 5. Contact

If you have any questions about this Privacy Policy, please contact us at [security@celtian.eu](mailto:security@celtian.eu).
