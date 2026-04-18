function injectModifyButton() {
    // Only run on the main PR page summary (Conversation tab)
    const isMainPRPage = /^\/[^\/]+\/[^\/]+\/pull\/\d+\/?$/.test(window.location.pathname);
    if (!isMainPRPage) return;

    const textareas = document.querySelectorAll('textarea');
    textareas.forEach(textarea => {
        if (textarea.closest('.refine-overlay')) return;

        const container = textarea.closest('form') || textarea.closest('.js-previewable-comment-form') || textarea.parentElement.parentElement;
        if (!container) return;
        if (container.querySelector('.refine-btn--trigger')) return;

        const primaryBtns = Array.from(container.querySelectorAll('button.btn-primary, button[type="submit"]'));
        let commentBtn = primaryBtns.find(btn => 
            btn.innerText.toLowerCase().includes('comment') || 
            btn.innerText.toLowerCase().includes('reply')
        );

        if (!commentBtn && primaryBtns.length > 0) commentBtn = primaryBtns[0];
        if (!commentBtn) return;

        const modifyBtn = document.createElement('button');
        modifyBtn.type = 'button';
        modifyBtn.className = 'btn refine-btn--trigger refine-btn--main refine-btn--conversation';
        modifyBtn.innerText = '✨ Refine';

        const isEditMode = commentBtn.innerText.toLowerCase().includes('update') || commentBtn.innerText.toLowerCase().includes('save');
        if (isEditMode) modifyBtn.classList.add('refine-btn--edit');

        const updateBtnState = () => { modifyBtn.disabled = textarea.value.trim() === ""; };
        textarea.addEventListener('input', updateBtnState);
        updateBtnState();
        
        const buttonContainer = commentBtn.parentNode;
        const allButtons = Array.from(buttonContainer.querySelectorAll('button:not(.refine-btn--trigger), a.btn, .btn:not(.refine-btn--trigger)'));
        const firstVisibleButton = allButtons.find(btn => btn.offsetWidth > 0 || btn.offsetHeight > 0 || btn.getClientRects().length > 0);

        if (firstVisibleButton) {
            buttonContainer.insertBefore(modifyBtn, firstVisibleButton);
        } else {
            buttonContainer.insertBefore(modifyBtn, buttonContainer.firstChild);
        }

        modifyBtn.onclick = (e) => { e.preventDefault(); openModal(textarea); };
    });
}

function injectModifyButtonChanges() {
    // Only run on the PR Changes (Files) tab
    const isChangesTab = window.location.pathname.endsWith('/changes') || window.location.pathname.includes('/pull/') && window.location.pathname.match(/\/changes\/?$/);
    if (!isChangesTab) return;

    const textareas = document.querySelectorAll('textarea');
    textareas.forEach(textarea => {
        if (textarea.closest('.refine-overlay')) return;
        if (textarea.dataset.refineInjected) return;

        // Deep Search: In modern GitHub React views, the textarea and footer are in different branches.
        // We traverse up to the main editor block to ensure we can see both.
        const container = textarea.closest('[class*="MarkdownEditor-module__container"]') || 
                         textarea.closest('.Box') ||
                         textarea.closest('form') || 
                         textarea.closest('.js-inline-comment-form-container') ||
                         textarea.parentElement.parentElement;
        if (!container) return;

        // Wide-net Search: Look for the primary action button.
        // We prioritize searching within the Footer module to avoid accidental matches in the Tab Nav (Header).
        const footerTarget = container.querySelector('[class*="Footer-module__footer"]');
        const searchScope = footerTarget || container;

        const editorButtons = Array.from(searchScope.querySelectorAll('button'));
        const primaryBtn = editorButtons.find(btn => {
            const txt = (btn.innerText || btn.getAttribute('aria-label') || "").toLowerCase();
            // Strict Matching: whole words only, explicitly excluding "preview" to avoid Tab Nav collision.
            return /\b(comment|reply|review|update|save)\b/i.test(txt) && !txt.includes('preview');
        });
        if (!primaryBtn) return;

        // Use the relative parent as the placement container (the group of action buttons)
        // We look for the most specific childrenStyling or just the immediate parent
        const placementContainer = primaryBtn.closest('[class*="childrenStyling"]') || 
                                 primaryBtn.parentElement;
        if (!placementContainer) return;

        const modifyBtn = document.createElement('button');
        modifyBtn.type = 'button';
        // Add Button classes for modern UI consistency
        modifyBtn.className = 'btn refine-btn--trigger refine-btn--main Button--secondary Button--medium Button';
        modifyBtn.innerText = '✨ Refine';

        const updateBtnState = () => { modifyBtn.disabled = textarea.value.trim() === ""; };
        textarea.addEventListener('input', updateBtnState);
        updateBtnState();

        // Find visible buttons for correct insertion point
        const allButtons = Array.from(placementContainer.querySelectorAll('button:not(.refine-btn--trigger), a.btn, .btn:not(.refine-btn--trigger)'));
        const firstVisibleButton = allButtons.find(btn => btn.offsetWidth > 0 || btn.offsetHeight > 0 || btn.getClientRects().length > 0);

        if (firstVisibleButton) {
            placementContainer.insertBefore(modifyBtn, firstVisibleButton);
        } else {
            placementContainer.insertBefore(modifyBtn, placementContainer.firstChild);
        }

        // Mark as injected
        textarea.dataset.refineInjected = 'true';

        modifyBtn.onclick = (e) => { e.preventDefault(); openModal(textarea); };
    });
}

function makeEl(tag, attrs = {}, ...children) {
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
    children.flat().forEach(c => {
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
    const overlay = makeEl('div', { id: 'refineSettingsOverlay', className: 'refine-overlay', style: { zIndex: '10001' } });
    const modal = makeEl('div', { 
        className: 'refine-modal', 
        role: 'dialog', 
        'aria-modal': 'true', 
        'aria-labelledby': 'settingsTitle',
        style: { maxWidth: '440px' } 
    });

    const header = makeEl('header', { className: 'refine-modal__header', style: { borderBottom: '1px solid var(--borderColor-muted, rgba(175, 184, 193, 0.2))' } },
        makeEl('h2', { id: 'settingsTitle', className: 'refine-modal__title' }, '⚙️ AI Settings'),
        makeEl('button', { className: 'refine-modal__btn--close', 'aria-label': 'Close', onclick: () => overlay.remove() }, '✕')
    );

    const gClearBtn = makeEl('button', { 
        className: 'refine-modal__btn--settings', 
        'aria-label': 'Clear Google Key', 
        title: 'Clear', 
        disabled: true,
        onclick: () => { 
            googleKeyInput.value = ''; 
            gClearBtn.disabled = true;
        } 
    }, '🗑️');

    const googleKeyInput = makeEl('input', { 
        id: 'googleKeyInput', 
        type: 'password', 
        className: 'refine-modal__input', 
        placeholder: 'Paste your Google API key...', 
        style: { flex: 1, height: '32px', boxSizing: 'border-box' },
        oninput: () => { gClearBtn.disabled = !googleKeyInput.value.trim(); }
    });

    const googleField = makeEl('div', { className: 'refine-modal__field' },
        makeEl('label', { for: 'googleKeyInput' }, 'Google Gemini API Key'),
        makeEl('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
            googleKeyInput,
            gClearBtn
        ),
        makeEl('div', { className: 'refine-modal__help-text' }, 
            'Used for Gemini models. ',
            makeEl('a', { href: 'https://aistudio.google.com/app/apikey', target: '_blank', style: { color: 'var(--fgColor-accent, #0969da)', fontWeight: '600' } }, 'Get key ↗')
        )
    );

    const aClearBtn = makeEl('button', { 
        className: 'refine-modal__btn--settings', 
        'aria-label': 'Clear Anthropic Key', 
        title: 'Clear', 
        disabled: true,
        onclick: () => { 
            anthropicKeyInput.value = ''; 
            aClearBtn.disabled = true;
        } 
    }, '🗑️');

    const anthropicKeyInput = makeEl('input', { 
        id: 'anthropicKeyInput', 
        type: 'password', 
        className: 'refine-modal__input', 
        placeholder: 'Paste your Anthropic API key...', 
        style: { flex: 1, height: '32px', boxSizing: 'border-box' },
        oninput: () => { aClearBtn.disabled = !anthropicKeyInput.value.trim(); }
    });

    const anthropicField = makeEl('div', { className: 'refine-modal__field', style: { marginBottom: '0' } },
        makeEl('label', { for: 'anthropicKeyInput' }, 'Anthropic Claude API Key'),
        makeEl('div', { style: { display: 'flex', gap: '8px', alignItems: 'center' } },
            anthropicKeyInput,
            aClearBtn
        ),
        makeEl('div', { className: 'refine-modal__help-text' }, 
            'Used for Claude models. ',
            makeEl('a', { href: 'https://console.anthropic.com/settings/keys', target: '_blank', style: { color: 'var(--fgColor-accent, #0969da)', fontWeight: '600' } }, 'Get key ↗')
        )
    );

    const footer = makeEl('footer', { className: 'refine-modal__footer' });
    const cancelBtn = makeEl('button', { className: 'btn', onclick: () => overlay.remove() }, 'Cancel');
    const saveBtn = makeEl('button', { className: 'btn btn-primary refine-btn--primary' }, 'Save Keys');

    footer.append(cancelBtn, saveBtn);

    const mainContent = makeEl('main', { className: 'refine-modal__content', style: { padding: '24px' } });
    mainContent.append(googleField, anthropicField);

    modal.append(header, mainContent, footer);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    chrome.storage.local.get(['googleApiKey', 'anthropicApiKey'], (res) => {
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
        chrome.storage.local.set({ 
            googleApiKey: document.getElementById('googleKeyInput').value.trim(), 
            anthropicApiKey: document.getElementById('anthropicKeyInput').value.trim() 
        }, () => {
            overlay.remove();
            const mainModal = document.querySelector('.refine-modal');
            if (mainModal) {
                const selector = mainModal.querySelector('#modelSelector');
                const genBtn = mainModal.querySelector('#regenerateRefine');
                if (selector && genBtn) refreshModelSelectorUI(mainModal, selector, genBtn);
            }
        });
    };

    const authorLink = makeEl('div', { 
        className: 'refine-modal__help-text',
        style: { marginTop: '24px', textAlign: 'center' } 
    }, 
        'Created with 💖 by ', 
        makeEl('a', { 
            href: 'https://github.com/Celtian', 
            target: '_blank',
            style: { color: 'var(--fgColor-accent, #0969da)', fontWeight: '600' },
            onclick: (e) => {
                if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
                    e.preventDefault();
                    openAuthorModal();
                }
            }
        }, 'Celtian ↗')
    );
    mainContent.appendChild(authorLink);
}

async function openAuthorModal() {
    const overlay = makeEl('div', { id: 'refineAuthorOverlay', className: 'refine-overlay', style: { zIndex: '10003' } });
    const modal = makeEl('div', { 
        className: 'refine-modal', 
        role: 'dialog', 
        'aria-modal': 'true', 
        'aria-labelledby': 'authorTitle',
        style: { maxWidth: '400px' } 
    });

    const header = makeEl('header', { className: 'refine-modal__header', style: { borderBottom: '1px solid var(--borderColor-muted, rgba(175, 184, 193, 0.2))' } },
        makeEl('h2', { id: 'authorTitle', className: 'refine-modal__title' }, '👨‍💻 About Creator'),
        makeEl('button', { className: 'refine-modal__btn--close', 'aria-label': 'Close', onclick: () => overlay.remove() }, '✕')
    );

    const mainContent = makeEl('main', { className: 'refine-modal__content refine-author', style: { padding: '32px 24px', textAlign: 'center' } });
    
    // Initial Skeletons
    const avatarLoader = makeEl('div', { className: 'refine-skeleton refine-skeleton--circle', style: { width: '100px', height: '100px', margin: '0 auto 16px auto' } });
    const nameLoader = makeEl('div', { className: 'refine-skeleton', style: { width: '150px', height: '24px', margin: '0 auto 8px auto' } });
    const bioLoader = makeEl('div', { className: 'refine-skeleton', style: { width: '220px', height: '16px', margin: '0 auto 24px auto' } });
    
    const statsLoader = makeEl('div', { className: 'refine-author__stats' },
        makeEl('div', {}, 
            makeEl('div', { className: 'refine-skeleton', style: { width: '40px', height: '24px' } }),
            makeEl('div', { className: 'refine-skeleton', style: { width: '60px', height: '12px' } })
        ),
        makeEl('div', {}, 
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
            if (response.error || !response.data) {
                mainContent.innerHTML = '<p style="color: var(--fgColor-danger, #cf222e);">Failed to load profile. Check your connection.</p>';
                console.error(response.error);
                return;
            }

            const data = response.data;
            mainContent.innerHTML = ''; // Clear loaders

            const avatar = makeEl('img', { 
                src: data.avatar_url, 
                className: 'refine-author__avatar',
                style: { width: '100px', height: '100px', borderRadius: '50%', marginBottom: '16px', border: '3px solid var(--borderColor-default, #d0d7de)' }
            });

            const name = makeEl('h2', { style: { margin: '0 0 4px 0', fontSize: '20px', fontWeight: 'bold' } }, data.name || data.login);
            const bio = makeEl('p', { style: { margin: '0 0 24px 0', fontSize: '14px', color: 'var(--fgColor-muted, #656d76)', lineHeight: '1.4' } }, data.bio || 'Building cool things with AI');

            const stats = makeEl('div', { className: 'refine-author__stats' },
                makeEl('div', {}, 
                    makeEl('div', { className: 'refine-author__stat-value' }, data.followers),
                    makeEl('div', { className: 'refine-author__stat-label' }, 'Followers')
                ),
                makeEl('div', {}, 
                    makeEl('div', { className: 'refine-author__stat-value' }, data.public_repos),
                    makeEl('div', { className: 'refine-author__stat-label' }, 'Projects')
                )
            );

            const links = makeEl('div', { style: { display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '8px' } },
                makeEl('a', { 
                    href: data.html_url, 
                    target: '_blank', 
                    className: 'btn btn-primary refine-btn--primary',
                    style: { display: 'flex', alignItems: 'center', justifyContent: 'center', height: '44px', textDecoration: 'none' }
                }, 'Follow on GitHub'),
                makeEl('a', { 
                    href: 'https://www.celtian.eu', 
                    target: '_blank', 
                    className: 'refine-btn--outline',
                    style: { height: '44px' }
                }, 'Visit Website ↗')
            );

            mainContent.append(avatar, name, bio, stats, links);
        } catch (err) {
            console.error('Author modal error:', err);
            openInfoModal('Error', `Failed to render author profile: ${err.message}`);
        }
    });
}


function openInfoModal(title, message) {
    const overlay = makeEl('div', { className: 'refine-overlay', style: { zIndex: '10002' } });
    const modal = makeEl('div', { 
        className: 'refine-modal', 
        role: 'alertdialog', 
        'aria-modal': 'true', 
        'aria-labelledby': 'infoTitle',
        style: { maxWidth: '400px' } 
    });

    const header = makeEl('header', { className: 'refine-modal__header' },
        makeEl('h2', { id: 'infoTitle', className: 'refine-modal__title' }, title),
        makeEl('button', { className: 'refine-modal__btn--close', 'aria-label': 'Close', onclick: () => overlay.remove() }, '✕')
    );

    const content = makeEl('main', { style: { margin: '16px 24px', fontSize: '14px', lineHeight: '1.5' } }, message);

    const footer = makeEl('footer', { className: 'refine-modal__footer' });
    const okBtn = makeEl('button', { className: 'btn btn-primary refine-btn--primary', onclick: () => overlay.remove() }, 'Got it');
    footer.appendChild(okBtn);

    modal.append(header, content, footer);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
}

function refreshModelSelectorUI(modal, selector, genBtn) {
    chrome.storage.local.get(['googleApiKey', 'anthropicApiKey'], (res) => {
        const hasGoogle = !!res.googleApiKey;
        const hasAnthropic = !!res.anthropicApiKey;
        const hasAny = hasGoogle || hasAnthropic;

        if (genBtn.classList.contains('refine-btn--is-generating')) return;

        genBtn.disabled = !hasAny;
        genBtn.title = hasAny ? 'Get a suggestion' : 'Please set your API keys first';

        // Disable entire selector if no keys available
        selector.disabled = !hasAny;

        const options = selector.querySelectorAll('option');
        options.forEach(opt => {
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
                hint = makeEl('div', { className: 'refine-banner refine-banner--info' }, 
                    makeEl('span', { style: { fontSize: '18px' } }, '💡'),
                    makeEl('div', { style: { flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' } }, 
                        makeEl('span', { style: { fontWeight: '600' } }, 'API Keys Required'),
                        makeEl('div', { style: { fontSize: '12px' } }, 
                            'Please set your ',
                            makeEl('a', { href: 'https://aistudio.google.com/app/apikey', target: '_blank', style: { color: 'inherit', fontWeight: 'bold' } }, 'Google'),
                            ' or ',
                            makeEl('a', { href: 'https://console.anthropic.com/settings/keys', target: '_blank', style: { color: 'inherit', fontWeight: 'bold' } }, 'Anthropic'),
                            ' keys in settings to enable refinement.'
                        )
                    ),
                    makeEl('button', { 
                        className: 'refine-btn--accent', 
                        onclick: openSettingsModal 
                    }, 'Settings')
                );
                const footer = modal.querySelector('.refine-modal__footer');
                if (footer) footer.prepend(hint);
            }
        } else if (hint) {
            hint.remove();
        }
    });
}

function openModal(textarea) {
    const originalText = textarea.value;
    let activePort = null;
    let accumulatedJson = '';

    // Helpers first (hoisted for use in handlers)
    function closeModal() {
        if (activePort) { try { activePort.disconnect(); } catch(e) {} }
        const overlay = document.getElementById('refineOverlay');
        if (overlay) overlay.remove();
        // Resume watching the page for new comment forms
        observer.observe(document.body, { childList: true, subtree: true });
    }

    function resetGeneratingState(regenBtn, spinner, modelSelector, acceptBtn, modal) {
        regenBtn.classList.remove('refine-btn--is-generating');
        regenBtn.innerText = '✨ Generate Suggestion';
        spinner.style.display = 'none';
        modelSelector.disabled = false;
        acceptBtn.disabled = false;
        refreshModelSelectorUI(modal, modelSelector, regenBtn);
    }

    function extractPartialSuggestion(jsonString) {
        if (!jsonString) return '';
        const cleanJson = jsonString.replace(/^```json\s*/, '').replace(/^```\s*/, '');
        const match = cleanJson.match(/"suggestion"\s*:\s*"((?:[^"\\]|\\.)*)/);
        if (match) {
            let val = match[1];
            return val.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
        }
        return '';
    }

    function getVibeLabel(type) {
        if (!type) return '--';
        const labels = {
            'negative': 'Negative 😡',
            'neutral': 'Neutral ⚪',
            'positive': 'Positive ✅'
        };
        return labels[type.toLowerCase()] || type;
    }

    function updateCharCount(box, counterEl) {
        if (!counterEl) return;
        counterEl.innerText = `${box.value.length} chars`;
    }

    function updateVibeUI(vibeSection, originalVibe, refinedVibe, originalScore, refinedScore) {
        if (!vibeSection) return;
        vibeSection.classList.remove('refine-vibe--is-loading');
        vibeSection.style.display = 'flex';
        
        // Even if data is missing, we ensure labels aren't showing "Analyzing..."
        const origEl = vibeSection.querySelector('#origVibe');
        const refinedEl = vibeSection.querySelector('#refinedVibe');
        const scoreLabel = modal.querySelector('#politenessScoreLabel');
        const percentLabel = vibeSection.querySelector('#politenessPercent');
        const meterFill = vibeSection.querySelector('#politenessMeterFill');

        if (originalVibe === undefined && refinedVibe === undefined) {
             if (origEl) origEl.innerText = '--';
             if (refinedEl) refinedEl.innerText = '--';
             return;
        }

        const osText = originalScore !== undefined ? ` (${originalScore}%)` : '';
        const rsText = refinedScore !== undefined ? ` (${refinedScore}%)` : '';
        
        if (origEl) origEl.innerText = getVibeLabel(originalVibe) + osText;
        if (refinedEl) refinedEl.innerText = getVibeLabel(refinedVibe) + rsText;

        const scoreToShow = refinedScore !== undefined ? refinedScore : 0;
        const numScore = Math.min(Math.max(parseInt(scoreToShow) || 0, 0), 100);
        
        if (scoreLabel) scoreLabel.innerText = `${numScore}%`;
        if (percentLabel) percentLabel.innerText = `${numScore}%`;
        if (meterFill) meterFill.style.width = `${numScore}%`;
        
        if (scoreLabel) {
            if (numScore > 80) scoreLabel.style.color = 'var(--fgColor-success, #1a7f37)';
            else if (numScore > 50) scoreLabel.style.color = 'var(--fgColor-attention, #9a6700)';
            else scoreLabel.style.color = 'var(--fgColor-danger, #cf222e)';
        }
    }

    function showError(modal, rawMsg, originalText, regenBtn, spinner, modelSelector, acceptBtn) {
        resetGeneratingState(regenBtn, spinner, modelSelector, acceptBtn, modal);
        const existingError = modal.querySelector('.refine-banner--danger');
        if (existingError) existingError.remove();

        let icon = '⚠️';
        let message = rawMsg;
        let isCritical = false;

        if (rawMsg.startsWith('RATE_LIMIT:')) {
            icon = '⏱️';
            message = 'You are being rate-limited. Please wait a moment and try again.';
        } else if (rawMsg.startsWith('SERVICE_UNAVAILABLE:')) {
            icon = '🔌';
            message = 'The AI service is temporarily overloaded. Please try again in a few seconds.';
        } else if (rawMsg.startsWith('BACKEND_DOWN:')) {
            icon = '🖥️';
            message = 'Cannot reach the local backend. Make sure it\'s running: <code>cd backend && node index.mjs</code>';
        } else if (rawMsg.includes('credit balance is too low')) {
            icon = '💰';
            message = makeEl('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
                makeEl('span', { style: { fontWeight: '600' } }, 'Anthropic: Insufficient Credits'),
                makeEl('span', {}, 'Your Anthropic account has no remaining balance. Please top up in the console.'),
                makeEl('a', { href: 'https://console.anthropic.com/settings/billing', target: '_blank', style: { color: 'inherit', fontWeight: 'bold' } }, 'Open Anthropic Billing ↗')
            );
            isCritical = true;
        } else if (rawMsg.includes('not found') || rawMsg.includes('404')) {
            icon = '🔍';
            message = makeEl('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
                makeEl('span', { style: { fontWeight: '600' } }, 'Model Not Found (404)'),
                makeEl('span', {}, 'The AI provider couldn\'t find that specific model version. I\'ve updated the internal mapping to fix this—please refresh and try again.'),
                makeEl('a', { href: '#', onclick: (e) => { e.preventDefault(); location.reload(); }, style: { color: 'inherit', fontWeight: 'bold' } }, 'Refresh Page 🔄')
            );
        } else if (rawMsg.startsWith('RELOAD_REQUIRED:')) {
            icon = '🔄';
            message = 'The extension was updated. <a href="#" id="hardReloadLink" style="color:inherit;font-weight:600;">Refresh this page</a> to reconnect.';
        } else if (rawMsg.startsWith('ERROR:')) {
            message = rawMsg.replace('ERROR:', '').trim();
        } else if (rawMsg.startsWith('BACKEND_ERROR:')) {
            message = rawMsg.replace('BACKEND_ERROR:', '').trim();
        }

        const banner = makeEl('div', { className: 'refine-banner refine-banner--danger' },
            makeEl('span', { style: { fontSize: '18px' } }, icon),
            makeEl('div', { style: { flex: 1 } }, message),
            makeEl('button', { className: 'refine-btn--retry', id: 'retryRefine' }, isCritical ? 'Close' : 'Retry')
        );

        const mainContent = modal.querySelector('.refine-modal__content');
        if (mainContent) {
            mainContent.prepend(banner);
        } else {
            const footer = modal.querySelector('.refine-modal__footer');
            if (footer) footer.prepend(banner);
        }

        const retryBtn = banner.querySelector('#retryRefine');
        if (retryBtn) {
            retryBtn.onclick = () => {
                banner.remove();
                startStreaming();
            };
        }

        const reloadLink = banner.querySelector('#hardReloadLink');
        if (reloadLink) {
            reloadLink.onclick = (e) => {
                e.preventDefault();
                location.reload();
            };
        }
    }

    // Main Streaming logic
    function startStreaming() {
        const regenBtn = modal.querySelector('#regenerateRefine') || currentRegenBtn;
        const spinner = modal.querySelector('#spinnerRefine') || currentSpinner;
        const modelSelector = modal.querySelector('#modelSelector') || currentModelSelector;
        const acceptBtn = modal.querySelector('#acceptRefine') || currentAcceptBtn;
        const box = modal.querySelector('#suggestionBox') || currentSuggBox;
        const suggCounter = modal.querySelector('#suggCounter') || currentSuggCounter;

        let generationStartTime = 0;
        
        if (regenBtn.classList.contains('refine-btn--is-generating')) {
            if (activePort) {
                try { activePort.postMessage({ action: 'stopGeneration' }); } catch(e) {}
                activePort.disconnect();
                activePort = null;
            }
            resetGeneratingState(regenBtn, spinner, modelSelector, acceptBtn, modal);
            return;
        }

        if (activePort) { try { activePort.disconnect(); } catch(e) {} }

        accumulatedJson = '';
        box.value = '';
        updateCharCount(box, suggCounter);
        generationStartTime = Date.now();
        
        const durationLab = modal.querySelector('#generationDuration');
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
        vibeSection.querySelector('#politenessMeterFill').style.width = '0%';
        vibeSection.querySelector('#origVibe').innerText = 'Analyzing...';
        vibeSection.querySelector('#refinedVibe').innerText = 'Preparing...';

        try {
            activePort = chrome.runtime.connect({ name: 'refineStream' });
            activePort.onDisconnect.addListener(() => {
                if (regenBtn.classList.contains('refine-btn--is-generating')) {
                    resetGeneratingState(regenBtn, spinner, modelSelector, acceptBtn, modal);
                }
            });
        } catch (e) {
            showError(modal, 'RELOAD_REQUIRED: Re-connecting...', originalText, regenBtn, spinner, modelSelector, acceptBtn);
            return;
        }

        chrome.storage.local.get(['googleApiKey', 'anthropicApiKey', 'preferredTone'], (keys) => {
            activePort.postMessage({ 
                action: 'refineComment', 
                text: originalText,
                model: modelSelector.value || null,
                tone: toneSelector.value || 'professional',
                googleApiKey: keys.googleApiKey || null,
                anthropicApiKey: keys.anthropicApiKey || null
            });
        });

        activePort.onMessage.addListener(msg => {
            if (msg.error) { 
                showError(modal, msg.error, originalText, regenBtn, spinner, modelSelector, acceptBtn); 
                return; 
            }

            if (msg.done) {
                try {
                    // Robust JSON extraction: Find the first { and last }
                    const firstBrace = accumulatedJson.indexOf('{');
                    const lastBrace = accumulatedJson.lastIndexOf('}');
                    
                    if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
                        throw new Error('No valid JSON object found in response');
                    }

                    const jsonToParse = accumulatedJson.substring(firstBrace, lastBrace + 1);
                    const full = JSON.parse(jsonToParse);
                    
                    if (full.suggestion) {
                        box.value = full.suggestion;
                        updateCharCount(box, suggCounter);
                    }
                    updateVibeUI(vibeSection, full.originalVibe, full.refinedVibe, full.originalScore, full.refinedScore);

                    const durationLab = modal.querySelector('#generationDuration');
                    if (durationLab && generationStartTime) {
                        const seconds = ((Date.now() - generationStartTime) / 1000).toFixed(1);
                        durationLab.innerText = `${seconds}s`;
                        durationLab.style.display = 'inline-block';
                    }
                } catch (e) {
                    console.error('Final JSON parse failed. Extract failed or invalid JSON.', e);
                    console.debug('Raw stream:', accumulatedJson);
                    // Ensure UI isn't stuck even on parse error
                    updateVibeUI(vibeSection); 
                }
                resetGeneratingState(regenBtn, spinner, modelSelector, acceptBtn, modal);
                return;
            }

            if (msg.chunk) {
                let chunkText = msg.chunk;
                if (chunkText.includes('MODEL_INFO:')) {
                    chunkText = chunkText.split('\n').filter(line => !line.trim().startsWith('MODEL_INFO:')).join('\n');
                }
                if (!chunkText) return;
                const trimmed = chunkText.trim();
                if (trimmed.startsWith('RATE_LIMIT:') || trimmed.startsWith('BACKEND_DOWN:') || trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
                    if (trimmed.startsWith('<')) {
                        showError(modal, 'BACKEND_ERROR: The AI server returned an invalid response (HTML). Check the backend logs.', originalText, regenBtn, spinner, modelSelector, acceptBtn);
                    } else {
                        showError(modal, trimmed, originalText, regenBtn, spinner, modelSelector, acceptBtn);
                    }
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

    // Start of actual construction
    observer.disconnect();

    const overlay = makeEl('div', { id: 'refineOverlay', className: 'refine-overlay' });
    const modal = makeEl('div', { 
        className: 'refine-modal', 
        role: 'dialog', 
        'aria-modal': 'true', 
        'aria-labelledby': 'mainModalTitle'
    });

    const header = makeEl('header', { className: 'refine-modal__header' });
    const title = makeEl('h2', { id: 'mainModalTitle', className: 'refine-modal__title' }, '✨ Refine Your Comment');
    const closeBtn = makeEl('button', { className: 'refine-modal__btn--close', 'aria-label': 'Close', onclick: closeModal }, '✕');
    header.append(title, closeBtn);

    const settingsBtn = makeEl('button', { className: 'refine-modal__btn--settings', 'aria-label': 'AI Settings', title: 'AI Settings', onclick: openSettingsModal }, '⚙️');
    const authorBtn = makeEl('button', { className: 'refine-modal__btn--settings', 'aria-label': 'About Creator', title: 'About Creator', onclick: openAuthorModal }, '👨‍💻');

    const spinnerSpan = makeEl('span', { 
        id: 'spinnerRefine', 
        style: { display: 'none', alignItems: 'center', gap: '6px', marginRight: '8px' } 
    }, 
        makeEl('div', { className: 'refine-modal__spinner' }),
        makeEl('span', { className: 'shimmer-text' }, 'Generating'),
        makeEl('span', { className: 'loading-dots' }, makeEl('span'), makeEl('span'), makeEl('span'))
    );

    const modelSelector = makeEl('select', { id: 'modelSelector', className: 'refine-modal__select' },
        makeEl('option', { value: '' }, 'Auto-fallback (default)'),
        makeEl('option', { value: 'googleai/gemini-3.1-flash-lite-preview' }, 'Gemini 3.1 Flash Lite (Fastest)'),
        makeEl('option', { value: 'googleai/gemini-3.1-flash' }, 'Gemini 2.5 Flash (Balanced)'),
        makeEl('option', { value: 'anthropic/claude-haiku-4-5' }, 'Claude 4.5 Haiku (Economic)'),
        makeEl('option', { value: 'anthropic/claude-sonnet-4-6' }, 'Claude 4.6 Sonnet (Powerful)'),
        makeEl('option', { value: 'googleai/gemini-3.1-pro-preview' }, 'Gemini 3.1 Pro (Premium)'),
        makeEl('option', { value: 'anthropic/claude-opus-4-7' }, 'Claude 4.7 Opus (Flagship)')
    );

    const toneSelector = makeEl('select', { id: 'toneSelector', className: 'refine-modal__select refine-modal__select--tone' },
        makeEl('option', { value: 'professional' }, 'Refinement: Professional 💼'),
        makeEl('option', { value: 'kind' }, 'Refinement: Kind 🌿'),
        makeEl('option', { value: 'concise' }, 'Refinement: Concise ⚡')
    );

    const toolbar = makeEl('section', { className: 'refine-modal__toolbar', 'aria-label': 'AI Configuration' });
    toolbar.append(modelSelector, toneSelector, authorBtn, settingsBtn);

    const origSentimentBadge = makeEl('span', { className: 'refine-sentiment' });
    const origCounter = makeEl('span', { className: 'refine-modal__char-counter' }, '0 chars');
    const origBox = makeEl('textarea', { className: 'refine-modal__box', readonly: '', disabled: '', rows: '3' });
    origBox.value = originalText;
    updateCharCount(origBox, origCounter);

    const suggSentimentBadge = makeEl('span', { className: 'refine-sentiment' });
    const suggCounter = makeEl('span', { id: 'suggCounter', className: 'refine-modal__char-counter' }, '0 chars');
    const suggBox = makeEl('textarea', { id: 'suggestionBox', className: 'refine-modal__box', readonly: '', disabled: '', rows: '3' });

    const vibeSection = makeEl('section', { className: 'refine-vibe', 'aria-label': 'Vibe Analysis' },
        makeEl('div', { className: 'refine-vibe__tone-shift' },
            makeEl('span', { id: 'origVibe' }, '--'),
            makeEl('span', { className: 'refine-vibe__arrow' }, '➔'),
            makeEl('span', { id: 'refinedVibe' }, '--')
        ),
        makeEl('div', { className: 'refine-vibe__politeness' },
            makeEl('div', { className: 'refine-vibe__labels' }, 
                makeEl('span', {}, 'Politeness Meter'),
                makeEl('span', { id: 'politenessPercent', style: { opacity: 0.8 } }, '0%')
            ),
            makeEl('div', { className: 'refine-vibe__meter' },
                makeEl('div', { id: 'politenessMeterFill', className: 'refine-vibe__meter-fill' })
            )
        )
    );

    const footer = makeEl('footer', { className: 'refine-modal__footer' });
    const cancelBtn = makeEl('button', { className: 'btn', onclick: closeModal }, 'Cancel');
    const regenBtn = makeEl('button', { id: 'regenerateRefine', className: 'btn', onclick: startStreaming }, '✨ Generate Suggestion');
    const acceptBtn = makeEl('button', { id: 'acceptRefine', className: 'btn btn-primary refine-btn--primary', disabled: '', onclick: () => {
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
        nativeSetter.call(textarea, suggBox.value);
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
        closeModal();
    }}, 'Accept & Replace');

    footer.append(cancelBtn, regenBtn, acceptBtn);

    const mainContent = makeEl('main', { className: 'refine-modal__content' });
    mainContent.append(
        makeEl('div', { className: 'refine-modal__label' }, 
            makeEl('span', {}, '📝 Original Comment'), 
            makeEl('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, 
                origSentimentBadge, 
                origCounter
            )
        ),
        origBox,
        makeEl('div', { className: 'refine-modal__label' }, 
            makeEl('span', {}, '🪄 Suggested Alternative'), 
            makeEl('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, 
                spinnerSpan,
                suggSentimentBadge, 
                suggCounter
            )
        ),
        suggBox,
        makeEl('div', { className: 'refine-modal__label' }, 
            makeEl('span', {}, '✨ Vibe Check'), 
            makeEl('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
                makeEl('span', { id: 'generationDuration', className: 'refine-modal__char-counter', style: { display: 'none' } }, '0.0s'),
                makeEl('span', { id: 'politenessScoreLabel', className: 'refine-modal__char-counter' }, '0%')
            )
        ),
        vibeSection
    );

    modal.append(header, toolbar, mainContent, footer);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // Closures for startStreaming to use if elements move
    const currentRegenBtn = regenBtn;
    const currentSpinner = spinnerSpan;
    const currentModelSelector = modelSelector;
    const currentAcceptBtn = acceptBtn;
    const currentSuggBox = suggBox;
    const currentSuggCounter = suggCounter;

    // Post-construction sync
    chrome.storage.local.get(['preferredModel', 'preferredTone'], (res) => {
        if (res.preferredModel) modelSelector.value = res.preferredModel;
        if (res.preferredTone) toneSelector.value = res.preferredTone;
    });

    modelSelector.onchange = () => chrome.storage.local.set({ preferredModel: modelSelector.value });
    toneSelector.onchange = () => chrome.storage.local.set({ preferredTone: toneSelector.value });

    refreshModelSelectorUI(modal, modelSelector, regenBtn);
}

// Watch for DOM changes (GitHub is a SPA) — debounced to avoid thrashing
let debounceTimer;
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
    attributeFilter: ['class', 'style', 'hidden']
});
injectModifyButton();
injectModifyButtonChanges();

// Global Escape key handler for Modal Stack Management
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        // Find all active overlays
        const overlays = Array.from(document.querySelectorAll('.refine-overlay'));
        if (overlays.length > 0) {
            // Stop GitHub or other site listeners from seeing this Escape press
            e.preventDefault();
            e.stopImmediatePropagation();

            // Sort by z-index descending to find the top-most modal
            const sortedOverlays = overlays.sort((a, b) => {
                const az = parseInt(window.getComputedStyle(a).zIndex) || 0;
                const bz = parseInt(window.getComputedStyle(b).zIndex) || 0;
                return bz - az;
            });

            const topOverlay = sortedOverlays[0];
            
            // Try to find the close button and click it to trigger cleanup logic
            // If not found (like in simple info modals), just remove the overlay
            const closeBtn = topOverlay.querySelector('.refine-modal__btn--close');
            if (closeBtn) {
                closeBtn.click();
            } else {
                topOverlay.remove();
                // If it was the main modal, we need to resume the observer
                if (topOverlay.id === 'refineOverlay') {
                    observer.observe(document.body, { childList: true, subtree: true });
                }
            }
        }
    }
}, true); // Capturing phase to intercept events early
