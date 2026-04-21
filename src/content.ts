import './styles.css';
import { z } from 'zod';

const RefineResponseSchema = z.object({
  suggestion: z.string(),
  originalVibe: z.string(),
  refinedVibe: z.string(),
  originalScore: z.number(),
  refinedScore: z.number(),
});

interface Settings {
  googleApiKey?: string;
  anthropicApiKey?: string;
  preferredTone?: string;
  preferredModel?: string;
}

function injectModifyButton() {
  const isMainPRPage = /^\/[^\/]+\/[^\/]+\/pull\/\d+\/?$/.test(window.location.pathname);
  if (!isMainPRPage) return;

  const textareas = document.querySelectorAll('textarea');
  textareas.forEach((textarea) => {
    if (textarea.closest('.refine-overlay')) return;

    const container =
      textarea.closest('form') ||
      textarea.closest('.js-previewable-comment-form') ||
      textarea.parentElement?.parentElement;
    if (!(container instanceof HTMLElement)) return;
    if (container.querySelector('.refine-btn--trigger')) return;

    const primaryBtns = Array.from(
      container.querySelectorAll('button.btn-primary, button[type="submit"]')
    ) as HTMLButtonElement[];

    let commentBtn = primaryBtns.find(
      (btn) =>
        btn.innerText.toLowerCase().includes('comment') ||
        btn.innerText.toLowerCase().includes('reply')
    );

    if (!commentBtn && primaryBtns.length > 0) commentBtn = primaryBtns[0];
    if (!commentBtn) return;

    const modifyBtn = document.createElement('button');
    modifyBtn.type = 'button';
    modifyBtn.className = 'btn refine-btn--trigger refine-btn--main refine-btn--conversation';
    modifyBtn.innerText = '✨ Refine';

    const isEditMode =
      commentBtn.innerText.toLowerCase().includes('update') ||
      commentBtn.innerText.toLowerCase().includes('save');
    if (isEditMode) modifyBtn.classList.add('refine-btn--edit');

    const updateBtnState = () => {
      modifyBtn.disabled = textarea.value.trim() === '';
    };
    textarea.addEventListener('input', updateBtnState);
    updateBtnState();

    const buttonContainer = commentBtn.parentNode as HTMLElement | null;
    if (!buttonContainer) return;

    // Ensure the container is a flexbox when multiple buttons are present
    // This prevents layout breakage if the primary button has 'width-full'
    if (!buttonContainer.classList.contains('d-flex')) {
      buttonContainer.classList.add('d-flex', 'flex-items-center', 'gap-1');
      // If the comment button was full width, we want it to still take available space
      if (commentBtn.classList.contains('width-full')) {
        commentBtn.style.flex = '1';
        commentBtn.classList.remove('width-full');
      }
    }

    const allButtons = Array.from(
      buttonContainer.querySelectorAll(
        'button:not(.refine-btn--trigger), a.btn, .btn:not(.refine-btn--trigger)'
      )
    ) as HTMLElement[];

    const firstVisibleButton = allButtons.find(
      (btn) => btn.offsetWidth > 0 || btn.offsetHeight > 0 || btn.getClientRects().length > 0
    );

    if (firstVisibleButton) {
      buttonContainer.insertBefore(modifyBtn, firstVisibleButton);
    } else {
      buttonContainer.insertBefore(modifyBtn, buttonContainer.firstChild);
    }

    modifyBtn.onclick = (e) => {
      e.preventDefault();
      openModal(textarea);
    };
  });
}

function injectModifyButtonChanges() {
  const isChangesTab =
    window.location.pathname.endsWith('/changes') ||
    (window.location.pathname.includes('/pull/') &&
      window.location.pathname.match(/\/changes\/?$/));
  if (!isChangesTab) return;

  const textareas = document.querySelectorAll('textarea');
  textareas.forEach((textarea) => {
    if (textarea.closest('.refine-overlay')) return;
    if (textarea.dataset.refineInjected) return;

    const container =
      textarea.closest('[class*="MarkdownEditor-module__container"]') ||
      textarea.closest('.Box') ||
      textarea.closest('form') ||
      textarea.closest('.js-inline-comment-form-container') ||
      textarea.parentElement?.parentElement;
    if (!(container instanceof HTMLElement)) return;

    const footerTarget = container.querySelector('[class*="Footer-module__footer"]');
    const searchScope = (footerTarget || container) as HTMLElement;

    const editorButtons = Array.from(searchScope.querySelectorAll('button')) as HTMLButtonElement[];
    const primaryBtn = editorButtons.find((btn) => {
      const txt = (btn.innerText || btn.getAttribute('aria-label') || '').toLowerCase();
      return /\b(comment|reply|review|update|save)\b/i.test(txt) && !txt.includes('preview');
    });
    if (!primaryBtn) return;

    const placementContainer = (primaryBtn.closest('[class*="childrenStyling"]') ||
      primaryBtn.parentElement) as HTMLElement | null;
    if (!placementContainer) return;

    // Ensure the container is a flexbox for better alignment
    if (!placementContainer.classList.contains('d-flex')) {
      placementContainer.classList.add('d-flex', 'flex-items-center', 'gap-1');
      if (primaryBtn.classList.contains('width-full')) {
        primaryBtn.style.flex = '1';
        primaryBtn.classList.remove('width-full');
      }
    }

    const modifyBtn = document.createElement('button');
    modifyBtn.type = 'button';
    modifyBtn.className =
      'btn refine-btn--trigger refine-btn--main Button--secondary Button--medium Button';
    modifyBtn.innerText = '✨ Refine';

    const updateBtnState = () => {
      modifyBtn.disabled = textarea.value.trim() === '';
    };
    textarea.addEventListener('input', updateBtnState);
    updateBtnState();

    const allButtons = Array.from(
      placementContainer.querySelectorAll(
        'button:not(.refine-btn--trigger), a.btn, .btn:not(.refine-btn--trigger)'
      )
    ) as HTMLElement[];

    const firstVisibleButton = allButtons.find(
      (btn) => btn.offsetWidth > 0 || btn.offsetHeight > 0 || btn.getClientRects().length > 0
    );

    if (firstVisibleButton) {
      placementContainer.insertBefore(modifyBtn, firstVisibleButton);
    } else {
      placementContainer.insertBefore(modifyBtn, placementContainer.firstChild);
    }

    textarea.dataset.refineInjected = 'true';

    modifyBtn.onclick = (e) => {
      e.preventDefault();
      openModal(textarea);
    };
  });
}

function makeEl<T extends keyof HTMLElementTagNameMap>(
  tag: T,
  attrs: Record<string, any> = {},
  ...children: (Node | string | null | undefined | (Node | string | null | undefined)[])[]
): HTMLElementTagNameMap[T] {
  const el = document.createElement(tag);
  if (attrs) {
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'className') el.className = v;
      else if (k === 'style' && v) Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') {
        el.addEventListener(k.substring(2).toLowerCase(), v);
      } else if (v !== null && v !== undefined) {
        el.setAttribute(k, v);
      }
    });
  }
  children.flat().forEach((c) => {
    if (c === null || c === undefined) return;
    if (c instanceof Node) {
      el.appendChild(c);
    } else {
      el.appendChild(document.createTextNode(String(c)));
    }
  });
  return el;
}

function openSettingsModal() {
  const overlay = makeEl('div', {
    id: 'refineSettingsOverlay',
    className: 'refine-overlay',
    style: { zIndex: '10001' },
  });
  const modal = makeEl('div', {
    className: 'refine-modal',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'settingsTitle',
    style: { maxWidth: '440px' },
  });

  const header = makeEl(
    'header',
    {
      className: 'refine-modal__header',
      style: { borderBottom: '1px solid var(--borderColor-muted, rgba(175, 184, 193, 0.2))' },
    },
    makeEl('h2', { id: 'settingsTitle', className: 'refine-modal__title' }, '⚙️ AI Settings'),
    makeEl(
      'button',
      {
        className: 'refine-modal__btn--close',
        'aria-label': 'Close',
        onclick: () => overlay.remove(),
      },
      '✕'
    )
  );

  const gClearBtn = makeEl(
    'button',
    {
      className: 'refine-modal__btn--settings',
      'aria-label': 'Clear Google Key',
      title: 'Clear',
      disabled: true,
      onclick: () => {
        googleKeyInput.value = '';
        gClearBtn.disabled = true;
      },
    },
    '🗑️'
  );

  const googleKeyInput = makeEl('input', {
    id: 'googleKeyInput',
    type: 'password',
    className: 'refine-modal__input',
    placeholder: 'Paste your Google API key...',
    style: { flex: 1, height: '32px', boxSizing: 'border-box' },
    oninput: () => {
      gClearBtn.disabled = !googleKeyInput.value.trim();
    },
  });

  const googleField = makeEl(
    'div',
    { className: 'refine-modal__field' },
    makeEl('label', { for: 'googleKeyInput' }, 'Google Gemini API Key'),
    makeEl(
      'div',
      { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
      googleKeyInput,
      gClearBtn
    ),
    makeEl(
      'div',
      { className: 'refine-modal__help-text' },
      'Used for Gemini models. ',
      makeEl(
        'a',
        {
          href: 'https://aistudio.google.com/app/apikey',
          target: '_blank',
          style: { color: 'var(--fgColor-accent, #0969da)', fontWeight: '600' },
        },
        'Get key ↗'
      )
    )
  );

  const aClearBtn = makeEl(
    'button',
    {
      className: 'refine-modal__btn--settings',
      'aria-label': 'Clear Anthropic Key',
      title: 'Clear',
      disabled: true,
      onclick: () => {
        anthropicKeyInput.value = '';
        aClearBtn.disabled = true;
      },
    },
    '🗑️'
  );

  const anthropicKeyInput = makeEl('input', {
    id: 'anthropicKeyInput',
    type: 'password',
    className: 'refine-modal__input',
    placeholder: 'Paste your Anthropic API key...',
    style: { flex: 1, height: '32px', boxSizing: 'border-box' },
    oninput: () => {
      aClearBtn.disabled = !anthropicKeyInput.value.trim();
    },
  });

  const anthropicField = makeEl(
    'div',
    { className: 'refine-modal__field', style: { marginBottom: '0' } },
    makeEl('label', { for: 'anthropicKeyInput' }, 'Anthropic Claude API Key'),
    makeEl(
      'div',
      { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
      anthropicKeyInput,
      aClearBtn
    ),
    makeEl(
      'div',
      { className: 'refine-modal__help-text' },
      'Used for Claude models. ',
      makeEl(
        'a',
        {
          href: 'https://console.anthropic.com/settings/keys',
          target: '_blank',
          style: { color: 'var(--fgColor-accent, #0969da)', fontWeight: '600' },
        },
        'Get key ↗'
      )
    )
  );

  const footer = makeEl('footer', { className: 'refine-modal__footer' });
  const cancelBtn = makeEl(
    'button',
    { className: 'btn', onclick: () => overlay.remove() },
    'Cancel'
  );
  const saveBtn = makeEl(
    'button',
    { className: 'btn btn-primary refine-btn--primary' },
    'Save Keys'
  );

  footer.append(cancelBtn, saveBtn);

  const mainContent = makeEl('main', {
    className: 'refine-modal__content',
    style: { padding: '24px' },
  });
  mainContent.append(googleField, anthropicField);

  modal.append(header, mainContent, footer);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  chrome.storage.local.get(['googleApiKey', 'anthropicApiKey'], (res: Settings) => {
    if (res.googleApiKey) {
      googleKeyInput.value = res.googleApiKey;
      gClearBtn.disabled = false;
    }
    if (res.anthropicApiKey) {
      anthropicKeyInput.value = res.anthropicApiKey;
      aClearBtn.disabled = false;
    }
  });

  saveBtn.onclick = () => {
    const gInput = document.getElementById('googleKeyInput') as HTMLInputElement | null;
    const aInput = document.getElementById('anthropicKeyInput') as HTMLInputElement | null;
    chrome.storage.local.set(
      {
        googleApiKey: gInput?.value.trim(),
        anthropicApiKey: aInput?.value.trim(),
      },
      () => {
        overlay.remove();
        const mainModal = document.querySelector('.refine-modal');
        if (mainModal instanceof HTMLElement) {
          const selector = mainModal.querySelector('#modelSelector');
          const genBtn = mainModal.querySelector('#regenerateRefine');
          if (selector instanceof HTMLSelectElement && genBtn instanceof HTMLButtonElement) {
            refreshModelSelectorUI(mainModal, selector, genBtn);
          }
        }
      }
    );
  };

  const authorLink = makeEl(
    'div',
    {
      className: 'refine-modal__help-text',
      style: { marginTop: '24px', textAlign: 'center' },
    },
    'Created with 💖 by ',
    makeEl(
      'a',
      {
        href: 'https://github.com/Celtian',
        target: '_blank',
        style: { color: 'var(--fgColor-accent, #0969da)', fontWeight: '600' },
        onclick: (e: MouseEvent) => {
          if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
            e.preventDefault();
            openAuthorModal();
          }
        },
      },
      'Celtian ↗'
    )
  );
  mainContent.appendChild(authorLink);
}

async function openAuthorModal() {
  const overlay = makeEl('div', {
    id: 'refineAuthorOverlay',
    className: 'refine-overlay',
    style: { zIndex: '10003' },
  });
  const modal = makeEl('div', {
    className: 'refine-modal',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'authorTitle',
    style: { maxWidth: '400px' },
  });

  const header = makeEl(
    'header',
    {
      className: 'refine-modal__header',
      style: { borderBottom: '1px solid var(--borderColor-muted, rgba(175, 184, 193, 0.2))' },
    },
    makeEl('h2', { id: 'authorTitle', className: 'refine-modal__title' }, '👨‍💻 About Creator'),
    makeEl(
      'button',
      {
        className: 'refine-modal__btn--close',
        'aria-label': 'Close',
        onclick: () => overlay.remove(),
      },
      '✕'
    )
  );

  const mainContent = makeEl('main', {
    className: 'refine-modal__content refine-author',
    style: { padding: '32px 24px', textAlign: 'center' },
  });

  const avatarLoader = makeEl('div', {
    className: 'refine-skeleton refine-skeleton--circle',
    style: { width: '100px', height: '100px', margin: '0 auto 16px auto' },
  });
  const nameLoader = makeEl('div', {
    className: 'refine-skeleton',
    style: { width: '150px', height: '24px', margin: '0 auto 8px auto' },
  });
  const bioLoader = makeEl('div', {
    className: 'refine-skeleton',
    style: { width: '220px', height: '16px', margin: '0 auto 24px auto' },
  });

  const statsLoader = makeEl(
    'div',
    { className: 'refine-author__stats' },
    makeEl(
      'div',
      {},
      makeEl('div', { className: 'refine-skeleton', style: { width: '40px', height: '24px' } }),
      makeEl('div', { className: 'refine-skeleton', style: { width: '60px', height: '12px' } })
    ),
    makeEl(
      'div',
      {},
      makeEl('div', { className: 'refine-skeleton', style: { width: '40px', height: '24px' } }),
      makeEl('div', { className: 'refine-skeleton', style: { width: '60px', height: '12px' } })
    )
  );

  mainContent.append(avatarLoader, nameLoader, bioLoader, statsLoader);

  modal.append(header, mainContent);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  chrome.runtime.sendMessage({ action: 'getAuthorProfile' }, (response) => {
    try {
      if (!response || response.error || !response.data) {
        mainContent.innerHTML =
          '<p style="color: var(--fgColor-danger, #cf222e);">Failed to load profile. Check your connection.</p>';
        console.error(response?.error);
        return;
      }

      const data = response.data;
      mainContent.innerHTML = '';

      const avatar = makeEl('img', {
        src: data.avatar_url,
        className: 'refine-author__avatar',
        style: {
          width: '100px',
          height: '100px',
          borderRadius: '50%',
          marginBottom: '16px',
          border: '3px solid var(--borderColor-default, #d0d7de)',
        },
      });

      const name = makeEl(
        'h2',
        { style: { margin: '0 0 4px 0', fontSize: '20px', fontWeight: 'bold' } },
        data.name || data.login
      );
      const bio = makeEl(
        'p',
        {
          style: {
            margin: '0 0 24px 0',
            fontSize: '14px',
            color: 'var(--fgColor-muted, #656d76)',
            lineHeight: '1.4',
          },
        },
        data.bio || 'Building cool things with AI'
      );

      const stats = makeEl(
        'div',
        { className: 'refine-author__stats' },
        makeEl(
          'div',
          {},
          makeEl('div', { className: 'refine-author__stat-value' }, data.followers),
          makeEl('div', { className: 'refine-author__stat-label' }, 'Followers')
        ),
        makeEl(
          'div',
          {},
          makeEl('div', { className: 'refine-author__stat-value' }, data.public_repos),
          makeEl('div', { className: 'refine-author__stat-label' }, 'Projects')
        )
      );

      const links = makeEl(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '8px' } },
        makeEl(
          'a',
          {
            href: data.html_url,
            target: '_blank',
            className: 'btn btn-primary refine-btn--primary',
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '44px',
              textDecoration: 'none',
            },
          },
          'Follow on GitHub'
        ),
        makeEl(
          'a',
          {
            href: 'https://www.celtian.eu',
            target: '_blank',
            className: 'refine-btn--outline',
            style: { height: '44px' },
          },
          'Visit Website ↗'
        )
      );

      mainContent.append(avatar, name, bio, stats, links);
    } catch (err: any) {
      console.error('Author modal error:', err);
      openInfoModal('Error', `Failed to render author profile: ${err.message}`);
    }
  });
}

function openInfoModal(title: string, message: string) {
  const overlay = makeEl('div', { className: 'refine-overlay', style: { zIndex: '10002' } });
  const modal = makeEl('div', {
    className: 'refine-modal',
    role: 'alertdialog',
    'aria-modal': 'true',
    'aria-labelledby': 'infoTitle',
    style: { maxWidth: '400px' },
  });

  const header = makeEl(
    'header',
    { className: 'refine-modal__header' },
    makeEl('h2', { id: 'infoTitle', className: 'refine-modal__title' }, title),
    makeEl(
      'button',
      {
        className: 'refine-modal__btn--close',
        'aria-label': 'Close',
        onclick: () => overlay.remove(),
      },
      '✕'
    )
  );

  const content = makeEl(
    'main',
    { style: { margin: '16px 24px', fontSize: '14px', lineHeight: '1.5' } },
    message
  );

  const footer = makeEl('footer', { className: 'refine-modal__footer' });
  const okBtn = makeEl(
    'button',
    { className: 'btn btn-primary refine-btn--primary', onclick: () => overlay.remove() },
    'Got it'
  );
  footer.appendChild(okBtn);

  modal.append(header, content, footer);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
}

function refreshModelSelectorUI(
  modal: HTMLElement,
  selector: HTMLSelectElement,
  genBtn: HTMLButtonElement
) {
  chrome.storage.local.get(['googleApiKey', 'anthropicApiKey'], (res: Settings) => {
    const hasGoogle = !!res.googleApiKey;
    const hasAnthropic = !!res.anthropicApiKey;
    const hasAny = hasGoogle || hasAnthropic;

    if (genBtn.classList.contains('refine-btn--is-generating')) return;

    genBtn.disabled = !hasAny;
    genBtn.title = hasAny ? 'Get a suggestion' : 'Please set your API keys first';

    selector.disabled = !hasAny;

    const options = Array.from(selector.querySelectorAll('option'));
    options.forEach((opt) => {
      const val = opt.value;
      if (val === '') opt.disabled = !hasAny;
      else if (val.startsWith('googleai/')) opt.disabled = !hasGoogle;
      else if (val.startsWith('anthropic/')) opt.disabled = !hasAnthropic;
    });

    if (selector.selectedOptions[0]?.disabled) {
      for (let opt of options) {
        if (!opt.disabled) {
          selector.value = opt.value;
          break;
        }
      }
    }

    let hint = modal.querySelector('.refine-banner--info');
    if (!hasAny) {
      if (!hint) {
        hint = makeEl(
          'div',
          { className: 'refine-banner refine-banner--info' },
          makeEl('span', { style: { fontSize: '18px' } }, '💡'),
          makeEl(
            'div',
            { style: { flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' } },
            makeEl('span', { style: { fontWeight: '600' } }, 'API Keys Required'),
            makeEl(
              'div',
              { style: { fontSize: '12px' } },
              'Please set your ',
              makeEl(
                'a',
                {
                  href: 'https://aistudio.google.com/app/apikey',
                  target: '_blank',
                  style: { color: 'inherit', fontWeight: 'bold' },
                },
                'Google'
              ),
              ' or ',
              makeEl(
                'a',
                {
                  href: 'https://console.anthropic.com/settings/keys',
                  target: '_blank',
                  style: { color: 'inherit', fontWeight: 'bold' },
                },
                'Anthropic'
              ),
              ' keys in settings to enable refinement.'
            )
          ),
          makeEl(
            'button',
            {
              className: 'refine-btn--banner',
              onclick: openSettingsModal,
            },
            'Settings'
          )
        );
        const mainContent = modal.querySelector('.refine-modal__content');
        if (mainContent instanceof HTMLElement) mainContent.prepend(hint);
      }
    } else if (hint) {
      hint.remove();
    }
  });
}

function openModal(textarea: HTMLTextAreaElement) {
  const originalText = textarea.value;
  let activePort: chrome.runtime.Port | null = null;
  let accumulatedJson = '';

  function closeModal() {
    if (activePort) {
      try {
        activePort.disconnect();
      } catch (e) {}
    }
    const overlay = document.getElementById('refineOverlay');
    if (overlay) overlay.remove();
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function resetGeneratingState(
    regenBtn: HTMLButtonElement,
    spinner: HTMLElement,
    modelSelector: HTMLSelectElement,
    acceptBtn: HTMLButtonElement,
    modal: HTMLElement
  ) {
    regenBtn.classList.remove('refine-btn--is-generating');
    regenBtn.innerText = '✨ Generate Suggestion';
    spinner.style.display = 'none';
    modelSelector.disabled = false;
    acceptBtn.disabled = false;
    refreshModelSelectorUI(modal, modelSelector, regenBtn);
  }

  function extractPartialSuggestion(jsonString: string) {
    if (!jsonString) return '';
    const cleanJson = jsonString.replace(/^```json\s*/, '').replace(/^```\s*/, '');
    const match = cleanJson.match(/"suggestion"\s*:\s*"((?:[^"\\]|\\.)*)/);
    if (match) {
      let val = match[1];
      return val.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    }
    return '';
  }

  function getVibeLabel(type: string) {
    if (!type) return '--';
    const labels: Record<string, string> = {
      negative: 'Negative 😡',
      neutral: 'Neutral ⚪',
      positive: 'Positive ✅',
    };
    return labels[type.toLowerCase()] || type;
  }

  function updateCharCount(box: HTMLTextAreaElement, counterEl: HTMLElement) {
    if (!counterEl) return;
    counterEl.innerText = `${box.value.length} chars`;
  }

  function updateVibeUI(
    vibeSection: HTMLElement,
    originalVibe?: string,
    refinedVibe?: string,
    originalScore?: number,
    refinedScore?: number
  ) {
    if (!vibeSection) return;
    vibeSection.classList.remove('refine-vibe--is-loading');
    vibeSection.style.display = 'flex';

    const origEl = vibeSection.querySelector('#origVibe') as HTMLElement | null;
    const refinedEl = vibeSection.querySelector('#refinedVibe') as HTMLElement | null;
    const scoreLabel = modal.querySelector('#politenessScoreLabel') as HTMLElement | null;
    const percentLabel = vibeSection.querySelector('#politenessPercent') as HTMLElement | null;
    const meterFill = vibeSection.querySelector('#politenessMeterFill') as HTMLElement | null;

    if (originalVibe === undefined && refinedVibe === undefined) {
      if (origEl) origEl.innerText = '--';
      if (refinedEl) refinedEl.innerText = '--';
      return;
    }

    const osText = originalScore !== undefined ? ` (${originalScore}%)` : '';
    const rsText = refinedScore !== undefined ? ` (${refinedScore}%)` : '';

    if (origEl) origEl.innerText = getVibeLabel(originalVibe || '') + osText;
    if (refinedEl) refinedEl.innerText = getVibeLabel(refinedVibe || '') + rsText;

    const scoreToShow = refinedScore !== undefined ? refinedScore : 0;
    const numScore = Math.min(Math.max(parseInt(String(scoreToShow)) || 0, 0), 100);

    if (scoreLabel) scoreLabel.innerText = `${numScore}%`;
    if (percentLabel) percentLabel.innerText = `${numScore}%`;
    if (meterFill) meterFill.style.width = `${numScore}%`;

    if (scoreLabel) {
      if (numScore > 80) scoreLabel.style.color = 'var(--fgColor-success, #1a7f37)';
      else if (numScore > 50) scoreLabel.style.color = 'var(--fgColor-attention, #9a6700)';
      else scoreLabel.style.color = 'var(--fgColor-danger, #cf222e)';
    }
  }

  function showError(
    modal: HTMLElement,
    rawMsg: string,
    originalText: string,
    regenBtn: HTMLButtonElement,
    spinner: HTMLElement,
    modelSelector: HTMLSelectElement,
    acceptBtn: HTMLButtonElement
  ) {
    resetGeneratingState(regenBtn, spinner, modelSelector, acceptBtn, modal);
    const existingError = modal.querySelector('.refine-banner--danger');
    if (existingError) existingError.remove();

    const lowMsg = rawMsg.toLowerCase();
    let icon = '⚠️';
    let message: string | HTMLElement = rawMsg;
    let isCritical = false;

    if (rawMsg.startsWith('RATE_LIMIT:')) {
      icon = '⏱️';
      message = 'You are being rate-limited. Please wait a moment and try again.';
    } else if (rawMsg.includes('credit balance is too low')) {
      icon = '💰';
      message = makeEl(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
        makeEl('span', { style: { fontWeight: '600' } }, 'Anthropic: Insufficient Credits'),
        makeEl(
          'span',
          {},
          'Your Anthropic account has no remaining balance. Please top up in the console.'
        ),
        makeEl(
          'a',
          {
            href: 'https://console.anthropic.com/settings/billing',
            target: '_blank',
            style: { color: 'inherit', fontWeight: 'bold' },
          },
          'Open Anthropic Billing ↗'
        )
      );
      isCritical = true;
    } else if (rawMsg.includes('not found') || rawMsg.includes('404')) {
      icon = '🔍';
      message = makeEl(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
        makeEl('span', { style: { fontWeight: '600' } }, 'Model Not Found (404)'),
        makeEl(
          'span',
          {},
          "The AI provider couldn't find that specific model version. I've updated the internal mapping to fix this—please refresh and try again."
        ),
        makeEl(
          'a',
          {
            href: '#',
            onclick: (e: MouseEvent) => {
              e.preventDefault();
              location.reload();
            },
            style: { color: 'inherit', fontWeight: 'bold' },
          },
          'Refresh Page 🔄'
        )
      );
    } else if (lowMsg.includes('api key not valid') || lowMsg.includes('invalid api key')) {
      icon = '🔑';
      message = 'Invalid API Key. Please check your credentials in settings.';
      isCritical = true;
    } else if (lowMsg.includes('failed to fetch') || lowMsg.includes('networkerror')) {
      icon = '🌐';
      message = 'Connection Error. Please check your internet connection and try again.';
    } else if (rawMsg.startsWith('RELOAD_REQUIRED:')) {
      icon = '🔄';
      message =
        'The extension was updated. <a href="#" id="hardReloadLink" style="color:inherit;font-weight:600;">Refresh this page</a> to reconnect.';
    } else if (rawMsg.startsWith('ERROR:')) {
      message = rawMsg.replace('ERROR:', '').trim();
    }

    const banner = makeEl(
      'div',
      { className: 'refine-banner refine-banner--danger' },
      makeEl('span', { style: { fontSize: '18px' } }, icon),
      makeEl('div', { style: { flex: 1 } }, message),
      makeEl('button', { className: 'refine-btn--retry', id: 'retryRefine' }, 'Retry')
    );

    const mainContent = modal.querySelector('.refine-modal__content') as HTMLElement | null;
    if (mainContent) {
      mainContent.prepend(banner);
    } else {
      const footer = modal.querySelector('.refine-modal__footer') as HTMLElement | null;
      if (footer) footer.prepend(banner);
    }

    const retryBtn = banner.querySelector('#retryRefine') as HTMLButtonElement | null;
    if (retryBtn) {
      retryBtn.onclick = () => {
        banner.remove();
        startStreaming();
      };
    }

    const reloadLink = banner.querySelector('#hardReloadLink') as HTMLElement | null;
    if (reloadLink) {
      reloadLink.onclick = (e) => {
        e.preventDefault();
        location.reload();
      };
    }
  }

  function startStreaming() {
    const regenBtn = (modal.querySelector('#regenerateRefine') ||
      currentRegenBtn) as HTMLButtonElement;
    const spinner = (modal.querySelector('#spinnerRefine') || currentSpinner) as HTMLElement;
    const modelSelector = (modal.querySelector('#modelSelector') ||
      currentModelSelector) as HTMLSelectElement;
    const acceptBtn = (modal.querySelector('#acceptRefine') ||
      currentAcceptBtn) as HTMLButtonElement;
    const box = (modal.querySelector('#suggestionBox') || currentSuggBox) as HTMLTextAreaElement;
    const suggCounter = (modal.querySelector('#suggCounter') || currentSuggCounter) as HTMLElement;

    let generationStartTime = 0;

    if (regenBtn.classList.contains('refine-btn--is-generating')) {
      if (activePort) {
        try {
          activePort.postMessage({ action: 'stopGeneration' });
        } catch (e) {}
        activePort.disconnect();
        activePort = null;
      }
      resetGeneratingState(regenBtn, spinner, modelSelector, acceptBtn, modal);
      return;
    }

    if (activePort) {
      try {
        activePort.disconnect();
      } catch (e) {}
    }

    accumulatedJson = '';
    box.value = '';
    updateCharCount(box, suggCounter);
    generationStartTime = Date.now();

    const durationLab = modal.querySelector('#generationDuration') as HTMLElement | null;
    if (durationLab) {
      durationLab.style.display = 'none';
      durationLab.innerText = '...';
    }

    spinner.style.display = 'inline-flex';
    acceptBtn.disabled = true;
    regenBtn.classList.add('refine-btn--is-generating');
    regenBtn.innerText = '🛑 Stop';
    modelSelector.disabled = true;

    vibeSection.classList.add('refine-vibe--is-loading');
    (vibeSection.querySelector('#politenessMeterFill') as HTMLElement).style.width = '0%';
    (vibeSection.querySelector('#origVibe') as HTMLElement).innerText = 'Analyzing...';
    (vibeSection.querySelector('#refinedVibe') as HTMLElement).innerText = 'Preparing...';

    try {
      activePort = chrome.runtime.connect({ name: 'refineStream' });
      activePort.onDisconnect.addListener(() => {
        if (regenBtn.classList.contains('refine-btn--is-generating')) {
          resetGeneratingState(regenBtn, spinner, modelSelector, acceptBtn, modal);
        }
      });
    } catch (e) {
      showError(
        modal,
        'RELOAD_REQUIRED: Re-connecting...',
        originalText,
        regenBtn,
        spinner,
        modelSelector,
        acceptBtn
      );
      return;
    }

    chrome.storage.local.get(
      ['googleApiKey', 'anthropicApiKey', 'preferredTone'],
      (keys: Settings) => {
        if (activePort) {
          activePort.postMessage({
            action: 'refineComment',
            text: originalText,
            model: modelSelector.value || null,
            tone: toneSelector.value || 'professional',
            googleApiKey: keys.googleApiKey || null,
            anthropicApiKey: keys.anthropicApiKey || null,
          });
        }
      }
    );

    if (activePort) {
      activePort.onMessage.addListener((msg) => {
        if (msg.error) {
          showError(modal, msg.error, originalText, regenBtn, spinner, modelSelector, acceptBtn);
          return;
        }

        if (msg.done) {
          try {
            const firstBrace = accumulatedJson.indexOf('{');
            const lastBrace = accumulatedJson.lastIndexOf('}');

            if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
              throw new Error('No valid JSON object found in response');
            }

            const jsonToParse = accumulatedJson.substring(firstBrace, lastBrace + 1);
            const raw = JSON.parse(jsonToParse);
            const full = RefineResponseSchema.parse(raw);

            box.value = full.suggestion;
            updateCharCount(box, suggCounter);

            updateVibeUI(
              vibeSection,
              full.originalVibe,
              full.refinedVibe,
              full.originalScore,
              full.refinedScore
            );

            const durationLab = modal.querySelector('#generationDuration') as HTMLElement | null;
            if (durationLab && generationStartTime) {
              const seconds = ((Date.now() - generationStartTime) / 1000).toFixed(1);
              durationLab.innerText = `${seconds}s`;
              durationLab.style.display = 'inline-block';
            }
          } catch (e) {
            console.error('Final JSON parse failed. Extract failed or invalid JSON.', e);
            console.debug('Raw stream:', accumulatedJson);
            updateVibeUI(vibeSection);
          }
          resetGeneratingState(regenBtn, spinner, modelSelector, acceptBtn, modal);
          return;
        }

        if (msg.chunk) {
          let chunkText = msg.chunk;
          if (chunkText.includes('MODEL_INFO:')) {
            chunkText = chunkText
              .split('\n')
              .filter((line: string) => !line.trim().startsWith('MODEL_INFO:'))
              .join('\n');
          }
          if (!chunkText) return;
          const trimmed = chunkText.trim();
          if (
            trimmed.startsWith('RATE_LIMIT:') ||
            trimmed.startsWith('<!DOCTYPE') ||
            trimmed.startsWith('<html')
          ) {
            showError(modal, trimmed, originalText, regenBtn, spinner, modelSelector, acceptBtn);
            return;
          }
          accumulatedJson += chunkText;
          const partial = extractPartialSuggestion(accumulatedJson);
          if (partial) {
            box.value = partial;
            updateCharCount(box, suggCounter);
            box.scrollTop = box.scrollHeight;
          }
        }
      });
    }
  }

  observer.disconnect();

  const overlay = makeEl('div', { id: 'refineOverlay', className: 'refine-overlay' });
  const modal = makeEl('div', {
    className: 'refine-modal',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'mainModalTitle',
  });

  const header = makeEl('header', { className: 'refine-modal__header' });
  const title = makeEl(
    'h2',
    { id: 'mainModalTitle', className: 'refine-modal__title' },
    '✨ Refine Your Comment'
  );
  const closeBtn = makeEl('button', {
    className: 'refine-modal__btn--close',
    'aria-label': 'Close',
    onclick: closeModal,
  });
  closeBtn.innerText = '✕';
  header.append(title, closeBtn);

  const settingsBtn = makeEl('button', {
    className: 'refine-modal__btn--settings',
    'aria-label': 'AI Settings',
    title: 'AI Settings',
    onclick: openSettingsModal,
  });
  settingsBtn.innerText = '⚙️';
  const authorBtn = makeEl('button', {
    className: 'refine-modal__btn--settings',
    'aria-label': 'About Creator',
    title: 'About Creator',
    onclick: openAuthorModal,
  });
  authorBtn.innerText = '👨‍💻';

  const spinnerSpan = makeEl(
    'span',
    {
      id: 'spinnerRefine',
      style: { display: 'none', alignItems: 'center', gap: '6px', marginRight: '8px' },
    },
    makeEl('div', { className: 'refine-modal__spinner' }),
    makeEl('span', { className: 'shimmer-text' }, 'Generating'),
    makeEl('span', { className: 'loading-dots' }, makeEl('span'), makeEl('span'), makeEl('span'))
  );

  const modelSelector = makeEl('select', {
    id: 'modelSelector',
    className: 'refine-modal__select',
  });
  modelSelector.append(
    makeEl('option', { value: '' }, 'Auto-fallback (default)'),
    makeEl(
      'option',
      { value: 'googleai/gemini-3.1-flash-lite-preview' },
      'Gemini 3.1 Flash Lite (Fastest)'
    ),
    makeEl('option', { value: 'googleai/gemini-3.1-flash' }, 'Gemini 2.5 Flash (Balanced)'),
    makeEl('option', { value: 'anthropic/claude-haiku-4-5' }, 'Claude 4.5 Haiku (Economic)'),
    makeEl('option', { value: 'anthropic/claude-sonnet-4-6' }, 'Claude 4.6 Sonnet (Powerful)'),
    makeEl('option', { value: 'googleai/gemini-3.1-pro-preview' }, 'Gemini 3.1 Pro (Premium)'),
    makeEl('option', { value: 'anthropic/claude-opus-4-7' }, 'Claude 4.7 Opus (Flagship)')
  );

  const toneSelector = makeEl('select', {
    id: 'toneSelector',
    className: 'refine-modal__select refine-modal__select--tone',
  });
  toneSelector.append(
    makeEl('option', { value: 'professional' }, 'Refinement: Professional 💼'),
    makeEl('option', { value: 'kind' }, 'Refinement: Kind 🌿'),
    makeEl('option', { value: 'concise' }, 'Refinement: Concise ⚡')
  );

  const toolbar = makeEl('section', {
    className: 'refine-modal__toolbar',
    'aria-label': 'AI Configuration',
  });
  toolbar.append(modelSelector, toneSelector, authorBtn, settingsBtn);

  const origSentimentBadge = makeEl('span', { className: 'refine-sentiment' });
  const origCounter = makeEl('span', { className: 'refine-modal__char-counter' }, '0 chars');
  const origBox = makeEl('textarea', {
    className: 'refine-modal__box',
    readonly: '',
    disabled: '',
    rows: '3',
  });
  origBox.value = originalText;
  updateCharCount(origBox, origCounter);

  const suggSentimentBadge = makeEl('span', { className: 'refine-sentiment' });
  const suggCounter = makeEl(
    'span',
    { id: 'suggCounter', className: 'refine-modal__char-counter' },
    '0 chars'
  );
  const suggBox = makeEl('textarea', {
    id: 'suggestionBox',
    className: 'refine-modal__box',
    readonly: '',
    disabled: '',
    rows: '3',
  });

  const vibeSection = makeEl(
    'section',
    { className: 'refine-vibe', 'aria-label': 'Vibe Analysis' },
    makeEl(
      'div',
      { className: 'refine-vibe__tone-shift' },
      makeEl('span', { id: 'origVibe' }, '--'),
      makeEl('span', { className: 'refine-vibe__arrow' }, '➔'),
      makeEl('span', { id: 'refinedVibe' }, '--')
    ),
    makeEl(
      'div',
      { className: 'refine-vibe__politeness' },
      makeEl(
        'div',
        { className: 'refine-vibe__labels' },
        makeEl('span', {}, 'Politeness Meter'),
        makeEl('span', { id: 'politenessPercent', style: { opacity: 0.8 } }, '0%')
      ),
      makeEl(
        'div',
        { className: 'refine-vibe__meter' },
        makeEl('div', { id: 'politenessMeterFill', className: 'refine-vibe__meter-fill' })
      )
    )
  );

  const footer = makeEl('footer', { className: 'refine-modal__footer' });
  const cancelBtn = makeEl('button', { className: 'btn', onclick: closeModal });
  cancelBtn.innerText = 'Cancel';
  const regenBtn = makeEl(
    'button',
    { id: 'regenerateRefine', className: 'btn', onclick: startStreaming },
    '✨ Generate Suggestion'
  );
  const acceptBtn = makeEl(
    'button',
    { id: 'acceptRefine', className: 'btn btn-primary refine-btn--primary', disabled: '' },
    'Accept & Replace'
  );

  acceptBtn.onclick = () => {
    const nativeSetter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      'value'
    )?.set;
    if (nativeSetter) {
      nativeSetter.call(textarea, suggBox.value);
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      textarea.dispatchEvent(new Event('change', { bubbles: true }));
    }
    closeModal();
  };

  footer.append(cancelBtn, regenBtn, acceptBtn);

  const mainContent = makeEl('main', { className: 'refine-modal__content' });
  mainContent.append(
    makeEl(
      'div',
      { className: 'refine-modal__label' },
      makeEl('span', {}, '📝 Original Comment'),
      makeEl(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        origSentimentBadge,
        origCounter
      )
    ),
    origBox,
    makeEl(
      'div',
      { className: 'refine-modal__label' },
      makeEl('span', {}, '🪄 Suggested Alternative'),
      makeEl(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        spinnerSpan,
        suggSentimentBadge,
        suggCounter
      )
    ),
    suggBox,
    makeEl(
      'div',
      { className: 'refine-modal__label' },
      makeEl('span', {}, '✨ Vibe Check'),
      makeEl(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
        makeEl(
          'span',
          {
            id: 'generationDuration',
            className: 'refine-modal__char-counter',
            style: { display: 'none' },
          },
          '0.0s'
        ),
        makeEl(
          'span',
          { id: 'politenessScoreLabel', className: 'refine-modal__char-counter' },
          '0%'
        )
      )
    ),
    vibeSection
  );

  modal.append(header, toolbar, mainContent, footer);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  const currentRegenBtn = regenBtn;
  const currentSpinner = spinnerSpan;
  const currentModelSelector = modelSelector;
  const currentAcceptBtn = acceptBtn;
  const currentSuggBox = suggBox;
  const currentSuggCounter = suggCounter;

  chrome.storage.local.get(['preferredModel', 'preferredTone'], (res: Settings) => {
    if (res.preferredModel) modelSelector.value = res.preferredModel;
    if (res.preferredTone) toneSelector.value = res.preferredTone;
  });

  modelSelector.onchange = () => {
    chrome.storage.local.set({ preferredModel: modelSelector.value });
    modal.querySelector('.refine-banner--danger')?.remove();
  };
  toneSelector.onchange = () => {
    chrome.storage.local.set({ preferredTone: toneSelector.value });
    modal.querySelector('.refine-banner--danger')?.remove();
  };

  refreshModelSelectorUI(modal, modelSelector, regenBtn);
}

let debounceTimer: any;
const observer = new MutationObserver(() => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    injectModifyButton();
    injectModifyButtonChanges();
  }, 300);
});
observer.observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['class', 'style', 'hidden'],
});
injectModifyButton();
injectModifyButtonChanges();

document.addEventListener(
  'keydown',
  (e) => {
    if (e.key === 'Escape') {
      const overlays = Array.from(document.querySelectorAll('.refine-overlay')) as HTMLElement[];
      if (overlays.length > 0) {
        e.preventDefault();
        e.stopImmediatePropagation();

        const sortedOverlays = overlays.sort((a, b) => {
          const az = parseInt(window.getComputedStyle(a).zIndex) || 0;
          const bz = parseInt(window.getComputedStyle(b).zIndex) || 0;
          return bz - az;
        });

        const topOverlay = sortedOverlays[0];

        const closeBtn = topOverlay.querySelector(
          '.refine-modal__btn--close'
        ) as HTMLElement | null;
        if (closeBtn) {
          closeBtn.click();
        } else {
          topOverlay.remove();
          if (topOverlay.id === 'refineOverlay') {
            observer.observe(document.body, { childList: true, subtree: true });
          }
        }
      }
    }
  },
  true
);
