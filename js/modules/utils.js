// ============================================================
// UTILITY FUNCTIONS
// Formatting, string manipulation, touch, and platform helpers.
// ============================================================

/**
 * Formats mathematical expression numbers with space thousand separators.
 * E.g., "1234567.89+5000" -> "1 234 567.89+5 000"
 */
// Languages that write the decimal separator as a comma (12 345,67)
const COMMA_DECIMAL_LANGS = ['ru', 'es', 'fr', 'de', 'it', 'pt', 'tr'];

/**
 * Returns the decimal separator for the current UI language.
 * Thousands are always grouped with spaces, so ',' and '.' are never ambiguous.
 */
function getDecimalSeparator() {
    const lang = (typeof state !== 'undefined' && state && state.lang) ? state.lang : 'en';
    return COMMA_DECIMAL_LANGS.includes(lang) ? ',' : '.';
}

function formatExpression(str) {
    if (!str) return '';
    const sep = getDecimalSeparator();
    return String(str).replace(/(\d+)([.,]\d*)?/g, (match, intPart, decPart) => {
        const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        return formattedInt + (decPart !== undefined ? sep + decPart.slice(1) : '');
    });
}

function formatNumberString(str) {
    return formatExpression(str);
}

/**
 * Calculates optimal decimal precision for displaying a currency conversion result.
 * Ensures significant digits are preserved for cryptocurrencies and high-value exchange rates,
 * avoiding truncation loss (e.g. 1 USD -> 0.0000125 BTC instead of 0.000012).
 * 
 * @param {number} result - Converted numerical value
 * @param {string} code - Target currency code
 * @returns {number} Decimal digits to display
 */
function getCurrencyDisplayDigits(result, code) {
    if (!result || isNaN(result) || result === 0) return 2;
    const abs = Math.abs(result);
    const isCrypto = ['BTC', 'ETH', 'TON', 'SOL', 'USDT', 'DOGE', 'XRP', 'BNB'].includes(code);

    if (abs >= 100) return 2;
    if (abs >= 0.1 && !isCrypto) return 2;
    if (abs >= 1 && isCrypto) return 4;

    const str = abs.toFixed(12);
    const decimalPart = str.split('.')[1] || '';
    let leadingZeros = 0;
    while (leadingZeros < decimalPart.length && decimalPart[leadingZeros] === '0') {
        leadingZeros++;
    }

    const needed = leadingZeros + (isCrypto ? 4 : 3);
    return Math.min(8, Math.max(2, needed));
}

/**
 * Formats a converted currency result with dynamic precision and clean trailing zeroes.
 * 
 * @param {number} result 
 * @param {string} code 
 * @returns {string} Formatted number string ready for display
 */
function formatConvertedValue(result, code) {
    if (result === 0 || isNaN(result)) return '';
    const digits = getCurrencyDisplayDigits(result, code);
    let formatted = result.toFixed(digits);

    if (digits > 2) {
        formatted = formatted.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
    } else {
        // Whole amounts are shown without a ".00" tail (100 instead of 100.00)
        formatted = formatted.replace(/\.00$/, '');
    }
    return formatNumberString(formatted);
}

/**
 * Shows a modal overlay, cancelling a close animation that may still be running.
 *
 * @param {HTMLElement} modal
 */
function showModal(modal) {
    if (!modal) return;
    clearTimeout(modal._closeTimer);
    modal.classList.remove('is-closing');
    modal.style.display = 'flex';
}

/**
 * Hides a modal overlay after its closing animation (instantly with reduced motion).
 *
 * @param {HTMLElement} modal
 */
function hideModal(modal) {
    if (!modal || modal.style.display === 'none' || modal.classList.contains('is-closing')) return;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || !modal.style.display) {
        modal.style.display = 'none';
        return;
    }
    modal.classList.add('is-closing');
    modal._closeTimer = setTimeout(() => {
        modal.classList.remove('is-closing');
        modal.style.display = 'none';
    }, 200);
}

function parseCleanNumber(str) {
    return String(str).replace(/\s/g, '').replace(/,/g, '.');
}

/**
 * Dynamically adjusts font size of currency input based on text length and viewport width.
 * Prevents horizontal overflow, scrolling, and number cutoffs on mobile screens.
 */
function adjustFontSize(input) {
    if (!input) return;
    const val = input.value || '';
    const len = val.length;
    const w = window.innerWidth;

    // Formula mode: the input spans the full card width, so keep text readable
    // and let the field scroll (caret is kept in view) instead of shrinking further.
    const card = input.closest ? input.closest('.currency-card') : null;
    if (card && card.classList.contains('has-formula')) {
        // Pick the largest readable size that fits; past the smallest one the field scrolls
        const sizes = ['1.1rem', '1rem', '0.92rem'];
        for (const size of sizes) {
            input.style.fontSize = size;
            if (input.scrollWidth <= input.clientWidth + 1) break;
        }
        return;
    }

    // Largest size (in 0.02rem steps) whose text width fits the field, measured on a canvas to avoid reflow
    const avail = input.clientWidth;
    if (len === 0 || avail <= 0) { input.style.fontSize = ''; return; }
    const maxRem = w <= 360 ? 1.35 : 1.5;
    const minRem = 0.74;
    const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const cs = getComputedStyle(input);
    const ctx = adjustFontSize._ctx || (adjustFontSize._ctx = document.createElement('canvas').getContext('2d'));
    ctx.font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
    const textPx100 = ctx.measureText(val).width;
    const fitRem = textPx100 > 0 ? ((avail - 2) * 0.96 / textPx100) * 100 / rootPx : maxRem;
    let rem = Math.max(minRem, Math.min(maxRem, Math.floor(fitRem * 50) / 50));
    input.style.fontSize = `${rem}rem`;
    // Canvas ignores tabular-nums, so step down if the real text still overflows
    while (rem > minRem && input.scrollWidth > input.clientWidth + 1) {
        rem = Math.max(minRem, Math.round((rem - 0.04) * 100) / 100);
        input.style.fontSize = `${rem}rem`;
    }
}

/**
 * Re-fits an input's font whenever its width changes (action buttons appearing, resize, rotation).
 */
function observeInputFit(input) {
    if (typeof ResizeObserver === 'undefined') return;
    if (!observeInputFit._ro) {
        observeInputFit._ro = new ResizeObserver(entries => {
            for (const entry of entries) {
                const el = entry.target;
                const w = Math.round(entry.contentRect.width);
                if (el._fitWidth === w) continue;
                el._fitWidth = w;
                adjustFontSize(el);
            }
        });
    }
    observeInputFit._ro.observe(input);
}

/**
 * Counts non-whitespace characters in a string.
 */
function countNonSpaces(str) {
    if (!str) return 0;
    let count = 0;
    for (let i = 0; i < str.length; i++) {
        if (!/\s/.test(str[i])) count++;
    }
    return count;
}

/**
 * Maps cursor position based on non-space character count.
 */
function findCursorPosByNonSpaceCount(str, targetCount) {
    if (targetCount <= 0) return 0;
    let count = 0;
    for (let i = 0; i < str.length; i++) {
        if (!/\s/.test(str[i])) {
            count++;
            if (count === targetCount) {
                return i + 1;
            }
        }
    }
    return str.length;
}

/**
 * Returns current cursor/selection bounds for an input element.
 */
function getCursorSelection(input) {
    let start = input.selectionStart;
    let end = input.selectionEnd;
    const val = input.value || '';
    if (start === null || end === null || start === undefined) {
        start = val.length;
        end = val.length;
    }
    return { start, end, val };
}

/**
 * Triggers subtle haptic feedback on supported mobile devices.
 */
function triggerHaptic(duration = 10) {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
            navigator.vibrate(duration);
        } catch (_) {}
    }
}

/**
 * Checks whether current device has touch capabilities.
 */
function isTouchDevice() {
    // Primary input is touch (phones/tablets). Touch-enabled laptops with a mouse/trackpad
    // as the primary pointer use the physical keyboard instead of the virtual keypad.
    if (window.matchMedia) {
        return window.matchMedia('(pointer: coarse)').matches && window.matchMedia('(hover: none)').matches;
    }
    return 'ontouchstart' in window;
}

/**
 * Checks if the current page load is an explicit user reload (F5 / Cmd+R / pull-to-refresh).
 */
function isPageReload() {
    try {
        const navEntries = performance.getEntriesByType('navigation');
        if (navEntries && navEntries.length > 0) {
            return navEntries[0].type === 'reload';
        }
        if (window.performance && window.performance.navigation) {
            return window.performance.navigation.type === 1; // PerformanceNavigation.TYPE_RELOAD
        }
    } catch (_) {}
    return false;
}

/**
 * Escapes unsafe HTML characters to prevent XSS.
 */
function escapeHTML(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Returns commonly recognized currency symbol for compact display.
 */
function getCurrencySymbol(code) {
    const symbols = {
        USD: '$', EUR: '€', RUB: '₽', GBP: '£', JPY: '¥', CNY: '¥',
        KZT: '₸', UAH: '₴', BYN: 'Br', GEL: '₾', AMD: '֏', TRY: '₺',
        ILS: '₪', INR: '₹', BRL: 'R$', KRW: '₩', CHF: 'Fr', UZS: 'soʻm'
    };
    return symbols[code] || code;
}

/**
 * Returns flag emoji or symbol for a given currency code.
 */
function getCurrencyFlag(code) {
    if (typeof state !== 'undefined' && state.customCurrencies && state.customCurrencies[code]) {
        return state.customCurrencies[code].flag || '🏷️';
    }
    if (typeof currencyDb !== 'undefined' && currencyDb[code] && currencyDb[code].f) {
        return currencyDb[code].f;
    }
    return '🏳️';
}
