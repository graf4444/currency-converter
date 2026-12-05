// ============================================================
// SHARE BREAKDOWN & CLIPBOARD EXPORT ENGINE
// Generates formatted currency calculation breakdowns and handles
// native Web Share API (navigator.share) with clipboard fallback.
// ============================================================

/**
 * Constructs an interactive direct link to the converter pre-filled
 * with the base currency and calculation amount.
 * 
 * @param {string} fromCode - Source currency code
 * @param {number|string} [amount] - Calculation amount
 * @param {string} [toCode] - Optional target currency code
 * @returns {string} Fully qualified web URL
 */
/**
 * Automatically detects the current base URL where the application is running
 * (localhost, Cloudflare Pages, GitHub Pages, or any custom domain)
 * and constructs an interactive deep-link with pre-filled conversion params.
 * 
 * @param {string} fromCode - Source currency code
 * @param {number|string} [amount] - Calculation amount
 * @param {string} [toCode] - Optional target currency code
 * @returns {string} Fully qualified web URL
 */
function getAppShareUrl(fromCode, amount, toCode) {
    let baseUrl = 'https://graf4444.github.io/currency-converter/';

    if (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin !== 'null') {
        const protocol = window.location.protocol;
        if (protocol === 'http:' || protocol === 'https:') {
            let path = window.location.pathname || '/';
            path = path.replace(/\/index\.html$/i, '/');
            if (!path.endsWith('/')) {
                path += '/';
            }
            baseUrl = `${window.location.origin}${path}`;
        }
    }

    const params = new URLSearchParams();

    let cleanFrom = fromCode;
    let customItem = null;
    if (typeof state !== 'undefined' && state.customCurrencies && state.customCurrencies[fromCode]) {
        customItem = state.customCurrencies[fromCode];
        cleanFrom = customItem.baseCode || customItem.code || fromCode;
    }

    let cleanTo = toCode;
    if (toCode && typeof state !== 'undefined' && state.customCurrencies && state.customCurrencies[toCode]) {
        const targetCustom = state.customCurrencies[toCode];
        cleanTo = targetCustom.baseCode || targetCustom.code || toCode;
    }

    if (cleanFrom) params.set('from', cleanFrom);
    if (cleanTo) params.set('to', cleanTo);
    if (amount) params.set('amount', amount);

    if (customItem) {
        if (customItem.rateValue) params.set('rate', customItem.rateValue);
        if (customItem.rateCurrency) params.set('rateTo', customItem.rateCurrency);
        if (customItem.note) params.set('note', customItem.note);
        if (!customItem.baseCode && customItem.name && customItem.name !== customItem.code) {
            params.set('name', customItem.name);
        }
        if (customItem.rateDirection && customItem.rateDirection !== 'direct') {
            params.set('dir', customItem.rateDirection);
        }
        if (customItem.flag && customItem.flag !== '🏷️' && customItem.flag !== '💵' && (!currencyDb || customItem.flag !== currencyDb[cleanFrom]?.f)) {
            params.set('flag', customItem.flag);
        }
    }

    const qs = params.toString();
    return qs ? `${baseUrl}?${qs}` : baseUrl;
}

/**
 * Returns human-friendly display label for currency sharing text and titles.
 * Resolves custom currencies cleanly (e.g. "USD (Наличные)", "USD (Свой курс)", "BONUS (Бонусы)")
 * avoiding internal technical IDs (e.g. "cust_USD_mvtt7y4h").
 * 
 * @param {string} code - Currency code or custom ID
 * @returns {string} Human-readable label
 */
function getCurrencyShareLabel(code) {
    if (typeof state !== 'undefined' && state.customCurrencies && state.customCurrencies[code]) {
        const item = state.customCurrencies[code];
        const displayCode = item.baseCode || item.code || 'CUSTOM';
        const note = item.note ? item.note.trim() : '';

        if (note) {
            return `${displayCode} (${note})`;
        }

        if (item.baseCode) {
            const customTag = (typeof i18n !== 'undefined' && state.lang && i18n[state.lang] && i18n[state.lang].customTag)
                ? i18n[state.lang].customTag
                : (state.lang === 'ru' ? 'Свой курс' : 'Custom Rate');
            return `${displayCode} (${customTag})`;
        }

        if (item.name && item.name.trim() !== displayCode) {
            return `${displayCode} (${item.name.trim()})`;
        }

        return displayCode;
    }
    return code;
}

/**
 * Returns flag emoji or symbol for a given currency code.
 * 
 * @param {string} code - Currency code
 * @returns {string} Flag emoji or empty string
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

/**
 * Generates a clean, readable text summary of the current conversion
 * with flags, bullet points, exchange rate date, and interactive app link.
 * 
 * Example:
 *   🇺🇸 100 USD =
 *   • 🇪🇺 94.20 EUR
 *   • 🇷🇺 9 250.00 RUB
 *   • 🇹🇷 3 675.00 TRY
 * 
 *   📅 Курс на 29.10.2026
 *   🔗 Конвертер валют:
 *   https://graf4444.github.io/currency-converter/?from=USD&amount=100
 * 
 * @param {string} [baseCode] - The source currency code (defaults to active input)
 * @returns {string} Formatted breakdown string
 */
function generateShareText(baseCode) {
    const code = baseCode || currentInputCode || (state.favorites && state.favorites[0]) || 'USD';
    const inputEl = document.getElementById(`input-${code}`);
    const rawVal = inputEl ? inputEl.value.trim() : (currentInputValue || '1');

    let val = evaluateMathExpression(rawVal);
    if (val === null) {
        val = parseFloat(parseCleanNumber(rawVal));
    }
    if (isNaN(val) || val <= 0) {
        val = 1;
    }

    const displayLabel = getCurrencyShareLabel(code);
    const baseFlag = getCurrencyFlag(code);
    const formattedBaseVal = formatNumberString(val.toString());
    const baseHeader = baseFlag ? `${baseFlag} ${formattedBaseVal} ${displayLabel} =` : `${formattedBaseVal} ${displayLabel} =`;
    const lines = [baseHeader];

    let toCode = null;
    if (state.favorites && state.favorites.length === 2) {
        toCode = state.favorites.find(c => c !== code) || null;
    }

    const baseRate = state.rates[code];
    if (baseRate && state.favorites) {
        state.favorites.forEach(c => {
            if (c !== code && state.rates[c]) {
                const result = val * (getPairRate(code, c) || 0);
                const formattedRes = formatConvertedValue(result, c);
                const targetFlag = getCurrencyFlag(c);
                const targetLabel = getCurrencyShareLabel(c);
                const itemLine = targetFlag ? `• ${targetFlag} ${formattedRes} ${targetLabel}` : `• ${formattedRes} ${targetLabel}`;
                lines.push(itemLine);
            }
        });
    }

    // Date & time formatting (DD.MM.YYYY, HH:MM)
    const d = state.lastUpdatedTimestamp ? new Date(state.lastUpdatedTimestamp) : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const dateStr = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
    const timeStr = `${pad(d.getHours())}:${pad(d.getMinutes())}`;

    const t = (typeof i18n !== 'undefined' && i18n[state.lang]) ? i18n[state.lang] : null;
    const rateOnText = (t && t.rateOn) ? t.rateOn : (state.lang === 'ru' ? 'Курс на' : 'Rates as of');
    const appTitle = (t && t.title) ? t.title : 'Currency Converter';

    const shareUrl = getAppShareUrl(code, val, toCode);

    lines.push('');
    lines.push(`📅 ${rateOnText} ${dateStr}, ${timeStr}`);
    lines.push(`🔗 ${appTitle}:`);
    lines.push(shareUrl);

    return lines.join('\n');
}

/**
 * Triggers native share sheet (on mobile/supported browsers)
 * or copies the calculation breakdown directly to clipboard.
 * 
 * @param {string} [baseCode] - Currency code
 * @param {Event} [e] - Click event
 */
async function shareBreakdown(baseCode, e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    triggerHaptic(15);

    const code = baseCode || currentInputCode || (state.favorites && state.favorites[0]) || 'USD';
    const shareText = generateShareText(code);
    const displayLabel = getCurrencyShareLabel(code);
    const t = (typeof i18n !== 'undefined' && i18n[state.lang]) ? i18n[state.lang] : null;
    const title = ((t && t.shareTitle) || '{label}: conversion breakdown').replace('{label}', displayLabel);
    const copiedMsg = (t && t.copiedToClipboard) 
        ? t.copiedToClipboard 
        : (state.lang === 'ru' ? 'Расчёт скопирован в буфер обмена' : 'Breakdown copied to clipboard');

    // 1. Try native Web Share API (mobile phones, Android, Safari iOS/macOS)
    if (navigator.share && isTouchDevice()) {
        try {
            await navigator.share({
                title: title,
                text: shareText
            });
            return;
        } catch (err) {
            // If user simply closed/aborted share dialog, exit cleanly
            if (err.name === 'AbortError') return;
        }
    }

    // 2. Clipboard fallback (desktop, or if native share failed/unsupported)
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareText);
            showToast(copiedMsg);
        } else {
            const textArea = document.createElement('textarea');
            textArea.value = shareText;
            textArea.style.position = 'fixed';
            textArea.style.opacity = '0';
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            showToast(copiedMsg);
        }
    } catch (clipErr) {
        console.error('Failed to copy to clipboard', clipErr);
        showToast(copiedMsg);
    }
}

/**
 * App link tagged with a `ref` source (qr / share / copy) — GoatCounter records it as the referrer.
 *
 * @param {string} ref - Traffic source tag
 * @returns {string}
 */
function getAppRefUrl(ref) {
    return `${getAppShareUrl()}?ref=${encodeURIComponent(ref)}`;
}

function openShareAppModal(e) {
    if (e) e.preventDefault();
    triggerHaptic(10);
    const modal = document.getElementById('share-app-modal');
    if (!modal) return;

    const urlText = document.getElementById('share-url-text');
    if (urlText) urlText.textContent = getAppShareUrl().replace(/^https?:\/\//, '').replace(/\/$/, '');

    const qrBox = document.getElementById('share-qr-img');
    const qrUrl = getAppRefUrl('qr');
    if (qrBox && qrBox.dataset.url !== qrUrl) {
        try {
            qrBox.innerHTML = generateQrSvg(qrUrl);
            qrBox.dataset.url = qrUrl;
        } catch (err) {
            console.error('QR generation failed', err);
        }
    }

    showModal(modal);
    modal.setAttribute('aria-hidden', 'false');
}

function closeShareAppModal() {
    triggerHaptic(8);
    const modal = document.getElementById('share-app-modal');
    if (!modal) return;
    hideModal(modal);
    modal.setAttribute('aria-hidden', 'true');
}

async function copyAppLink() {
    triggerHaptic(15);
    const t = (typeof i18n !== 'undefined' && i18n[state.lang]) ? i18n[state.lang] : {};
    await copyTextWithToast(getAppRefUrl('copy'), t.appLinkCopied || 'App link copied');
}

async function copyTextWithToast(text, toastMsg) {
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
        } else {
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.opacity = '0';
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
        }
        showToast(toastMsg);
    } catch (clipErr) {
        console.error('Failed to copy to clipboard', clipErr);
    }
}

/**
 * Opens the native share sheet with a short app pitch and the tagged link;
 * without one, copies the same text + link so it can be pasted into a message.
 */
async function shareAppNative() {
    triggerHaptic(15);
    const t = (typeof i18n !== 'undefined' && i18n[state.lang]) ? i18n[state.lang] : {};
    const title = t.title || 'Currency Converter';
    const text = [
        `💱 ${title} — ${t.shareAppText || 'fast and works offline'}`,
        t.shareAppFeatures || '✓ All world currencies and crypto\n✓ Your exchange office rate\n✓ Built-in calculator, no ads'
    ].join('\n');
    const url = getAppRefUrl('share');
    if (navigator.share) {
        try {
            await navigator.share({ title, text, url });
            return;
        } catch (err) {
            if (err.name === 'AbortError') return;
        }
    }
    await copyTextWithToast(`${text}\n\n${url}`, t.shareTextCopied || 'Text copied — paste it into a message');
}

/**
 * Removes the `ref` tag from the address bar once analytics has read it
 * (async scripts run before window `load`).
 */
function stripRefParam() {
    const strip = () => setTimeout(() => {
        try {
            const url = new URL(window.location.href);
            if (!url.searchParams.has('ref')) return;
            url.searchParams.delete('ref');
            window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
        } catch (_) {}
    }, 0);
    if (document.readyState === 'complete') strip();
    else window.addEventListener('load', strip, { once: true });
}

/**
 * Attaches share button listeners (keypad header, footer app share modal).
 */
function setupShareEvents() {
    stripRefParam();

    const footerShareBtn = document.getElementById('ui-footer-share-btn');
    if (footerShareBtn) footerShareBtn.addEventListener('click', openShareAppModal);

    const closeBtn = document.getElementById('ui-share-app-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeShareAppModal);

    const copyBtn = document.getElementById('ui-share-copy-btn');
    if (copyBtn) copyBtn.addEventListener('click', copyAppLink);

    const actionBtn = document.getElementById('ui-share-app-action-btn');
    if (actionBtn) actionBtn.addEventListener('click', shareAppNative);

    const keypadShareBtn = document.getElementById('keypad-share');
    if (keypadShareBtn) {
        keypadShareBtn.addEventListener('click', (e) => {
            shareBreakdown(currentInputCode, e);
        });
    }
}
