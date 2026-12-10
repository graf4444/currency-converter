// ============================================================
// TOUCH DETECTION & VIRTUAL KEYPAD CONTROLLER
// In-app calculator keypad, smooth slide animations, and touch positioning.
// ============================================================

function isCurrencyActive(code, input) {
    if (currentEditingCode !== code) return false;
    if (isTouchDevice()) {
        return document.body.classList.contains('has-keypad-open');
    }
    return document.activeElement === input;
}

/**
 * Keeps the active card visible above the keypad. Reserves bottom space equal to the
 * keypad height so every card (not only the active one) stays reachable by scrolling.
 */
function updateListPositionForCard(card, keypad) {
    if (!card) {
        document.body.style.paddingBottom = '';
        return;
    }

    const keypadEl = keypad || document.getElementById('virtual-keypad');
    const keypadHeight = (keypadEl && keypadEl.offsetHeight > 0) ? keypadEl.offsetHeight : 340;
    document.body.style.paddingBottom = `${keypadHeight + 16}px`;

    const safeBottom = window.innerHeight - keypadHeight - 16;
    const rect = card.getBoundingClientRect();

    if (rect.bottom > safeBottom) {
        window.scrollBy({ top: Math.round(rect.bottom - safeBottom), behavior: 'smooth' });
    } else if (rect.top < 8) {
        window.scrollBy({ top: Math.round(rect.top - 8), behavior: 'smooth' });
    }
}

/**
 * Marks an input so that the next typed digit replaces its value instead of appending.
 * Operators keep the value (continue the calculation from the converted amount).
 */
function armReplaceOnType(input) {
    document.querySelectorAll('.currency-input.replace-pending').forEach(el => {
        if (el !== input) disarmReplaceOnType(el);
    });
    if (!input || !input.value) return;
    input.dataset.replaceOnType = '1';
    input.classList.add('replace-pending');
}

function disarmReplaceOnType(input) {
    if (!input) return;
    delete input.dataset.replaceOnType;
    input.classList.remove('replace-pending');
}

function isReplaceArmed(input) {
    return Boolean(input && input.dataset.replaceOnType === '1');
}

// Any caret move or selection made by the user (drag, double-click, arrows, long-press)
// switches the field to in-place editing, so formulas can be edited anywhere.
document.addEventListener('selectionchange', () => {
    const el = document.activeElement;
    if (!el || !el.classList || !el.classList.contains('currency-input') || !isReplaceArmed(el)) return;
    const len = el.value.length;
    if (el.selectionStart !== len || el.selectionEnd !== len) disarmReplaceOnType(el);
});

// Keypad layout: 'simple' (amount entry) or 'calc' (all operators); the user's choice lives in state.keypadMode
let keypadViewMode = null;

function applyKeypadMode(mode) {
    mode = mode || keypadViewMode || state.keypadMode || 'simple';
    keypadViewMode = mode;
    document.querySelectorAll('.keypad-grid[data-mode]').forEach(grid => {
        grid.hidden = grid.dataset.mode !== mode;
    });
    const btn = document.getElementById('keypad-mode-btn');
    if (btn) {
        const t = (typeof i18n !== 'undefined' && i18n[state.lang]) || {};
        const isCalc = mode === 'calc';
        const title = isCalc ? (t.keypadSimpleMode || 'Number pad') : (t.keypadCalcMode || 'Calculator');
        btn.setAttribute('aria-pressed', String(isCalc));
        btn.setAttribute('title', title);
        btn.setAttribute('aria-label', title);
        const label = document.getElementById('keypad-mode-label');
        if (label) label.textContent = isCalc ? '123' : '+−×÷';
    }
}

/**
 * Flips the sign of the last number in an expression: "6*6" → "6*-6", "10-6" → "10+6", "-5" → "5".
 */
function toggleLastNumberSign(clean) {
    const m = clean.match(/(\d+\.?\d*|\.\d+)$/);
    if (!m) return clean;
    const pos = clean.length - m[0].length;
    const prev = clean[pos - 1];
    const head = clean.slice(0, pos - 1);
    if (prev === '-') {
        const isUnary = pos - 1 === 0 || /[+\-*/(^]$/.test(head);
        return head + (isUnary ? '' : '+') + m[0];
    }
    if (prev === '+' && head && /[\d.)%]$/.test(head)) return head + '-' + m[0];
    return clean.slice(0, pos) + '-' + m[0];
}

function setKeypadMode(mode) {
    state.keypadMode = mode;
    if (typeof debouncedSaveState === 'function') debouncedSaveState();
    else saveState();
    applyKeypadMode(mode);
    const keypad = document.getElementById('virtual-keypad');
    if (activeInputEl && keypad && document.body.classList.contains('has-keypad-open')) {
        updateListPositionForCard(activeInputEl.closest('.currency-card'), keypad);
    }
}

function openVirtualKeypad(input) {
    if (!input || input.disabled) return;

    if (isClosingKeypad) {
        clearTimeout(keypadCloseTimeout);
        isClosingKeypad = false;
        const kp = document.getElementById('virtual-keypad');
        if (kp) kp.classList.remove('is-closing');
    }
    
    const keypad = document.getElementById('virtual-keypad');
    const sameInputAlreadyOpen = activeInputEl === input && keypad &&
        !keypad.hasAttribute('hidden') && keypad.classList.contains('is-visible');

    activeInputEl = input;
    currentInputCode = input.dataset.code;
    const code = currentInputCode;
    const titleEl = document.getElementById('keypad-active-code');

    // Keep the caret where the user tapped when re-tapping the field being edited;
    // only a freshly opened currency starts with the caret at the end.
    if (!sameInputAlreadyOpen) {
        try {
            const valLen = input.value.length;
            input.setSelectionRange(valLen, valLen);
        } catch (_) {}
    }
    
    if (keypad) {
        if (titleEl) {
            let displayCode = code;
            let noteSnippet = '';
            if (typeof state !== 'undefined' && state.customCurrencies && state.customCurrencies[code]) {
                const item = state.customCurrencies[code];
                displayCode = item.baseCode || item.code || code;
                if (item.note) {
                    noteSnippet = ` • ${item.note}`;
                }
            }
            const name = getCurrencyName(code);
            titleEl.textContent = `${displayCode} - ${name}${noteSnippet}`;
        }
        
        // Highlight active card
        document.querySelectorAll('.currency-card').forEach(card => card.classList.remove('active-input-card'));
        const parentCard = input.closest('.currency-card');
        if (parentCard) parentCard.classList.add('active-input-card');

        // A field that already holds a formula needs the operators, whatever the saved preference
        applyKeypadMode(isFormulaValue(input.value) ? 'calc' : state.keypadMode);

        if (useCustomKeypad) {
            if (isTouchDevice()) {
                input.setAttribute('inputmode', 'none');
            }
            
            const alreadyVisible = !keypad.hasAttribute('hidden') && keypad.classList.contains('is-visible');

            keypad.classList.remove('is-closing');
            keypad.removeAttribute('hidden');

            if (!alreadyVisible) {
                requestAnimationFrame(() => {
                    keypad.classList.add('is-visible');
                    document.body.classList.add('has-keypad-open');

                    if (parentCard) {
                        updateListPositionForCard(parentCard, keypad);
                    }
                });
            } else {
                if (parentCard) {
                    updateListPositionForCard(parentCard, keypad);
                }
            }
        } else {
            input.setAttribute('inputmode', 'decimal');
            keypad.classList.remove('is-visible');
            keypad.setAttribute('hidden', '');
            updateListPositionForCard(null);
            document.body.classList.remove('has-keypad-open');
        }
    }
}

let ghostClickBlockUntil = 0;

function blockGhostClicks(durationMs = 450) {
    ghostClickBlockUntil = Date.now() + durationMs;
}

// Intercept synthesized ghost clicks in capture phase to protect underlying UI
document.addEventListener('click', (e) => {
    if (Date.now() < ghostClickBlockUntil) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
    }
}, true);

document.addEventListener('pointerdown', (e) => {
    if (Date.now() < ghostClickBlockUntil && !e.target.closest('#virtual-keypad')) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
    }
}, true);

function closeVirtualKeypad() {
    if (isClosingKeypad) return;
    isClosingKeypad = true;
    currentEditingCode = null;
    lastCloseKeypadTime = Date.now();
    triggerHaptic(8);
    blockGhostClicks(450);
    
    const keypad = document.getElementById('virtual-keypad');
    document.querySelectorAll('.currency-card').forEach(card => card.classList.remove('active-input-card'));
    
    // Smoothly slide currency cards back to natural position
    updateListPositionForCard(null);
    
    if (keypad && !keypad.hasAttribute('hidden')) {
        // Trigger smooth slide-down animation
        keypad.classList.remove('is-visible');
        keypad.classList.add('is-closing');

        clearTimeout(keypadCloseTimeout);
        keypadCloseTimeout = setTimeout(() => {
            keypad.setAttribute('hidden', '');
            keypad.classList.remove('is-closing');
            document.body.classList.remove('has-keypad-open');
            isClosingKeypad = false;
        }, 380);
    } else {
        document.body.classList.remove('has-keypad-open');
        isClosingKeypad = false;
    }

    if (activeInputEl) {
        // Finish a pending expression (e.g. "4 515,68*2") instead of leaving it unevaluated
        if (/[+\-*/()%^]/.test(activeInputEl.value) && typeof applyMathResult === 'function') {
            applyMathResult(activeInputEl);
        }
        try { activeInputEl.blur(); } catch (_) {}
    }
    disarmReplaceOnType(activeInputEl);
    activeInputEl = null;
}

function handleKeypadPress(key) {
    let input = activeInputEl;
    if (!input && currentEditingCode) {
        input = document.getElementById(`input-${currentEditingCode}`);
    }
    if (!input && currentInputCode) {
        input = document.getElementById(`input-${currentInputCode}`);
    }
    if (!input) {
        const activeCard = document.querySelector('.currency-card.active-input-card');
        if (activeCard) input = activeCard.querySelector('.currency-input');
    }
    if (!input) {
        const firstInput = document.querySelector('.currency-input:not([disabled])');
        if (firstInput) input = firstInput;
    }
    if (!input) return;
    activeInputEl = input;
    currentEditingCode = input.dataset.code;
    currentInputCode = input.dataset.code;
    
    triggerHaptic(key === '=' || key === 'C' ? 16 : 10);

    if (isReplaceArmed(input)) {
        disarmReplaceOnType(input);
        if (/^[0-9.(]$/.test(key) || key === 'BACKSPACE') {
            // First digit after switching currency starts a new amount
            input.value = '';
            input.setSelectionRange(0, 0);
            if (key === 'BACKSPACE') {
                currentInputValue = '';
                input.dispatchEvent(new Event('input', { bubbles: true }));
                return;
            }
        } else {
            const len = input.value.length;
            input.setSelectionRange(len, len);
        }
    }

    if (key === 'C') {
        disarmReplaceOnType(input);
        input.value = '';
        currentInputValue = '';
        input.setSelectionRange(0, 0);
        clearAllInputs();
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return;
    }
    
    if (key === 'MODE_CALC') {
        setKeypadMode('calc');
        return;
    }

    if (key === '=') {
        // '=' shows the result; the next tap finishes editing
        if (isFormulaValue(input.value)) {
            applyMathResult(input);
            return;
        }
        closeVirtualKeypad();
        return;
    }

    if (key === 'NEGATE') {
        const clean = input.value.replace(/\s/g, '').replace(/,/g, '.');
        const toggled = toggleLastNumberSign(clean);
        if (toggled === clean) return;
        input.value = formatExpression(toggled);
        currentInputValue = toggled;
        const len = input.value.length;
        input.setSelectionRange(len, len);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        return;
    }

    if (key === 'DONE') {
        if (isFormulaValue(input.value)) applyMathResult(input);
        closeVirtualKeypad();
        return;
    }

    let { start, end, val } = getCursorSelection(input);

    if (key === 'BACKSPACE') {
        if (val.length === 0) return;

        // If cursor was reset to 0 (e.g. mobile blur or selection collapsed on focus),
        // fallback to deleting the last character so backspace is always immediate and reliable.
        if (start === 0 && end === 0) {
            start = val.length;
            end = val.length;
        }

        let newRaw = '';
        let targetNonSpaces = 0;
        
        if (start !== end) {
            const before = val.slice(0, start);
            const after = val.slice(end);
            targetNonSpaces = countNonSpaces(before);
            newRaw = before + after;
        } else {
            if (start === 0) return;
            
            let deleteFrom = start - 1;
            while (deleteFrom > 0 && /\s/.test(val[deleteFrom])) {
                deleteFrom--;
            }
            const before = val.slice(0, deleteFrom);
            const after = val.slice(start);
            targetNonSpaces = countNonSpaces(before);
            newRaw = before + after;
        }

        let cleanVal = newRaw.replace(/,/g, '.').replace(/\s/g, '').replace(/[^0-9.\+\-\*\/\(\)%^]/g, '');
        let formatted = formatExpression(cleanVal);
        input.value = formatted;
        currentInputValue = cleanVal;
        
        const newCursorPos = findCursorPosByNonSpaceCount(formatted, targetNonSpaces);
        input.setSelectionRange(newCursorPos, newCursorPos);
        
        input.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
        const before = val.slice(0, start);
        const after = val.slice(end);
        // "000" only extends a number; on its own it would just be leading zeros
        if (key === '000' && !/\d\s*$/.test(before)) return;
        const targetNonSpaces = countNonSpaces(before) + key.length;
        const newRaw = before + key + after;

        let cleanVal = newRaw.replace(/,/g, '.').replace(/\s/g, '').replace(/[^0-9.\+\-\*\/\(\)%^]/g, '');
        let formatted = formatExpression(cleanVal);
        input.value = formatted;
        currentInputValue = cleanVal;

        const newCursorPos = findCursorPosByNonSpaceCount(formatted, targetNonSpaces);
        input.setSelectionRange(newCursorPos, newCursorPos);

        input.dispatchEvent(new Event('input', { bubbles: true }));
    }
}

/**
 * Attaches event listeners for keypad buttons, close controls, and outside clicks.
 */
function setupKeypadEvents() {
    const keypad = document.getElementById('virtual-keypad');
    if (keypad) {
        // Prevent touches/clicks from falling through or re-triggering while keypad is closing
        const dropClosingEvent = (e) => {
            if (isClosingKeypad) {
                e.preventDefault();
                e.stopPropagation();
            }
        };
        keypad.addEventListener('click', dropClosingEvent, true);
        keypad.addEventListener('pointerdown', dropClosingEvent, true);
    }

    // Holding backspace keeps deleting, speeding up after a few characters
    let repeatTimer = null;
    const stopRepeat = () => {
        if (repeatTimer) clearTimeout(repeatTimer);
        repeatTimer = null;
    };
    const startRepeat = (key) => {
        stopRepeat();
        let count = 0;
        const tick = () => {
            if (isClosingKeypad || !document.body.classList.contains('has-keypad-open')) return stopRepeat();
            handleKeypadPress(key);
            count++;
            repeatTimer = setTimeout(tick, count < 8 ? 90 : 45);
        };
        repeatTimer = setTimeout(tick, 400);
    };
    ['pointerup', 'pointercancel', 'blur'].forEach(type => window.addEventListener(type, stopRepeat));

    document.querySelectorAll('.key-btn').forEach(btn => {
        const handlePress = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (isClosingKeypad) return;
            const key = btn.dataset.key;
            handleKeypadPress(key);
            if (key === 'BACKSPACE') startRepeat(key);
        };

        btn.addEventListener('pointerdown', handlePress);
        btn.addEventListener('pointerleave', stopRepeat);
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
        });
    });

    const keypadCloseBtn = document.getElementById('keypad-close');
    if (keypadCloseBtn) {
        const handleClose = (e) => {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            closeVirtualKeypad();
        };
        keypadCloseBtn.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
        });
        keypadCloseBtn.addEventListener('click', handleClose);
    }

    const keypadHideBtn = document.getElementById('keypad-hide-btn');
    if (keypadHideBtn) {
        const handleHide = (e) => {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            closeVirtualKeypad();
        };
        keypadHideBtn.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
        });
        keypadHideBtn.addEventListener('click', handleHide);
    }

    const keypadModeBtn = document.getElementById('keypad-mode-btn');
    if (keypadModeBtn) {
        keypadModeBtn.addEventListener('pointerdown', (e) => {
            // Keep focus (and the caret) in the field being edited
            e.preventDefault();
            e.stopPropagation();
        });
        keypadModeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (isClosingKeypad) return;
            triggerHaptic(10);
            setKeypadMode(keypadViewMode === 'calc' ? 'simple' : 'calc');
        });
    }

    // Close keypad when clicking outside input fields, cards, or keypad
    document.addEventListener('pointerdown', (e) => {
        const target = e.target;
        if (
            !target.closest('#virtual-keypad') &&
            !target.closest('.currency-card') &&
            !target.closest('#search-modal') &&
            !target.closest('header') &&
            !target.closest('#ui-add-btn') &&
            !target.closest('#ui-exit-quick-mode-btn') &&
            !target.closest('.smart-paste-banner')
        ) {
            if (document.body.classList.contains('has-keypad-open') && !isClosingKeypad) {
                closeVirtualKeypad();
            } else if (!isTouchDevice()) {
                currentEditingCode = null;
            }
        }
    });

    window.addEventListener('resize', () => {
        if (document.body.classList.contains('has-keypad-open') && activeInputEl) {
            const parentCard = activeInputEl.closest('.currency-card');
            const keypad = document.getElementById('virtual-keypad');
            updateListPositionForCard(parentCard, keypad);
        }
    });
}
