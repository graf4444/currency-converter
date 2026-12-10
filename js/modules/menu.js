// ============================================================
// APP MENU — tri-fold brochure: the converter page swings aside
// and the menu flap unfolds from behind it
// ============================================================

const MENU_ANIM_MS = 520;
const MENU_EDGE_PX = 64;
let appMenuCloseTimer = null;

function isAppMenuOpen() {
    const menu = document.getElementById('app-menu');
    return !!menu && menu.getAttribute('aria-hidden') === 'false';
}

function localizeAppMenu() {
    const t = (typeof i18n !== 'undefined' && i18n[state.lang]) ? i18n[state.lang] : i18n['en'];
    const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    };
    setText('ui-menu-title', t.menu || 'Menu');
    setText('ui-menu-lang-label', t.selectLanguage || 'Language');
    setText('ui-menu-list-text', t.add || 'Customize Currency List');
    setText('ui-menu-install-text', t.installApp || 'Install App');
    setText('ui-menu-share-text', t.shareApp || 'Share');

    const fab = document.getElementById('menu-fab');
    if (fab) {
        fab.setAttribute('aria-label', t.menu || 'Menu');
        fab.setAttribute('title', t.menu || 'Menu');
    }
    const closeBtn = document.getElementById('ui-menu-close-btn');
    if (closeBtn) closeBtn.setAttribute('aria-label', t.closeMenu || 'Close menu');

    const langSelect = document.getElementById('menu-lang-select');
    if (langSelect) langSelect.value = state.lang;

    syncAppMenuTheme();

    const version = document.getElementById('app-version');
    setText('ui-menu-version', version ? version.textContent : '');
}

function syncAppMenuTheme() {
    const themeBtn = document.getElementById('theme-btn');
    const icon = document.getElementById('ui-menu-theme-icon');
    const text = document.getElementById('ui-menu-theme-text');
    if (!themeBtn || !icon || !text) return;
    icon.textContent = themeBtn.textContent;
    text.textContent = themeBtn.getAttribute('aria-label') || '';
}

function syncAppMenuInstall() {
    const footerBtn = document.getElementById('ui-footer-install-btn');
    const item = document.getElementById('ui-menu-install-btn');
    if (!item) return;
    item.hidden = !!footerBtn && footerBtn.style.display === 'none';
}

// Measures how far the converter page must travel so that only
// a MENU_EDGE_PX strip of it stays on screen next to the menu flap.
function updateBrochureGeometry() {
    const root = document.documentElement;
    const container = document.querySelector('.container');
    if (!container) return;
    const vw = window.innerWidth;
    const flapWidth = Math.min(340, vw - MENU_EDGE_PX);
    // Measure without the current transform
    const prev = container.style.transform;
    container.style.transform = 'none';
    const rect = container.getBoundingClientRect();
    container.style.transform = prev;
    const isRTL = root.dir === 'rtl';
    const shift = isRTL
        ? Math.max(0, rect.right - (vw - flapWidth))
        : Math.max(0, flapWidth - rect.left);
    root.style.setProperty('--brochure-flap', flapWidth + 'px');
    root.style.setProperty('--brochure-shift', (isRTL ? -shift : shift) + 'px');
}

function openAppMenu() {
    const menu = document.getElementById('app-menu');
    const fab = document.getElementById('menu-fab');
    if (!menu || isAppMenuOpen()) return;

    if (document.body.classList.contains('has-keypad-open') && typeof closeVirtualKeypad === 'function') {
        closeVirtualKeypad();
    }
    if (document.activeElement && document.activeElement.classList.contains('currency-input')) {
        document.activeElement.blur();
    }

    clearTimeout(appMenuCloseTimer);
    localizeAppMenu();
    syncAppMenuInstall();
    updateBrochureGeometry();
    triggerHaptic(10);

    menu.style.display = 'flex';
    menu.setAttribute('aria-hidden', 'false');
    if (fab) fab.setAttribute('aria-expanded', 'true');
    document.body.classList.remove('brochure-closing');
    document.body.classList.add('brochure-active', 'has-app-menu-open');

    // Next frame so the folded state is painted before unfolding
    requestAnimationFrame(() => requestAnimationFrame(() => {
        document.body.classList.add('brochure-open');
        const closeBtn = document.getElementById('ui-menu-close-btn');
        if (closeBtn) closeBtn.focus({ preventScroll: true });
    }));
}

function closeAppMenu(restoreFocus = true) {
    const menu = document.getElementById('app-menu');
    const fab = document.getElementById('menu-fab');
    if (!menu || !isAppMenuOpen()) return;

    const container = document.querySelector('.container');
    if (container) {
        container.style.transition = '';
        container.style.transform = '';
    }

    menu.setAttribute('aria-hidden', 'true');
    if (fab) fab.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('brochure-open', 'has-app-menu-open');
    document.body.classList.add('brochure-closing');

    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    clearTimeout(appMenuCloseTimer);
    appMenuCloseTimer = setTimeout(() => {
        document.body.classList.remove('brochure-active', 'brochure-closing');
        menu.style.display = 'none';
    }, reduceMotion ? 0 : MENU_ANIM_MS);

    if (restoreFocus && fab) fab.focus({ preventScroll: true });
}

// Fold the brochure back first, then run the action
function runAppMenuAction(action) {
    closeAppMenu(false);
    setTimeout(action, 220);
}

// While open, the visible strip of the converter page closes the menu:
// a tap folds it back, a drag towards the menu follows the finger.
function setupBrochureEdge(container) {
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let tracking = false;
    let moved = false;
    const isRTL = () => document.documentElement.dir === 'rtl';

    container.addEventListener('click', (e) => {
        if (!isAppMenuOpen()) return;
        e.preventDefault();
        e.stopPropagation();
        if (!moved) closeAppMenu();
    }, true);

    container.addEventListener('touchstart', (e) => {
        if (!isAppMenuOpen() || e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        dx = 0;
        moved = false;
        tracking = true;
    }, { passive: true });

    container.addEventListener('touchmove', (e) => {
        if (!tracking) return;
        const moveX = e.touches[0].clientX - startX;
        const moveY = e.touches[0].clientY - startY;
        if (!moved && Math.abs(moveY) > Math.abs(moveX)) {
            tracking = false;
            return;
        }
        dx = isRTL() ? Math.max(0, moveX) : Math.min(0, moveX);
        if (Math.abs(dx) > 6) moved = true;
        container.style.transition = 'none';
        container.style.transform = `perspective(1400px) translateX(calc(var(--brochure-shift) + ${dx}px)) rotateY(var(--brochure-tilt))`;
    }, { passive: true });

    const end = () => {
        if (!tracking) return;
        tracking = false;
        container.style.transition = '';
        if (Math.abs(dx) > 50) {
            closeAppMenu();
        } else {
            container.style.transform = '';
        }
        setTimeout(() => { moved = false; }, 0);
    };
    container.addEventListener('touchend', end);
    container.addEventListener('touchcancel', end);
}

function setupAppMenuEvents() {
    const fab = document.getElementById('menu-fab');
    const menu = document.getElementById('app-menu');
    if (!fab || !menu) return;

    fab.addEventListener('click', (e) => {
        e.preventDefault();
        if (isAppMenuOpen()) closeAppMenu(); else openAppMenu();
    });

    menu.querySelectorAll('[data-menu-close]').forEach(el => {
        el.addEventListener('click', () => closeAppMenu());
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isAppMenuOpen()) closeAppMenu();
    });

    window.addEventListener('resize', () => {
        if (isAppMenuOpen()) updateBrochureGeometry();
    });

    const langPicker = document.getElementById('lang-picker');
    const langSelect = document.getElementById('menu-lang-select');
    if (langPicker && langSelect) {
        langSelect.innerHTML = langPicker.innerHTML;
        langSelect.value = state.lang;
        langSelect.addEventListener('change', () => {
            langPicker.value = langSelect.value;
            langPicker.dispatchEvent(new Event('change'));
            localizeAppMenu();
            // RTL flips which side the brochure opens to
            updateBrochureGeometry();
        });
    }

    const themeItem = document.getElementById('ui-menu-theme-btn');
    const themeBtn = document.getElementById('theme-btn');
    if (themeItem && themeBtn) {
        themeItem.addEventListener('click', () => {
            themeBtn.click();
            syncAppMenuTheme();
        });
    }

    const proxies = {
        'ui-menu-list-btn': 'ui-add-btn',
        'ui-menu-install-btn': 'ui-footer-install-btn',
        'ui-menu-share-btn': 'ui-footer-share-btn'
    };
    Object.keys(proxies).forEach(id => {
        const item = document.getElementById(id);
        if (!item) return;
        item.addEventListener('click', () => {
            const target = document.getElementById(proxies[id]);
            if (target) runAppMenuAction(() => target.click());
        });
    });

    const container = document.querySelector('.container');
    if (container) setupBrochureEdge(container);

    localizeAppMenu();
}
