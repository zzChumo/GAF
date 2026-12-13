/* ==========================================================================
   GS App Frame — ChatUI (CUI) Script Layer (depends on gaf/gaf.js)
   Version: 3.12-1.00_release | WTFPL v2
   ========================================================================== */
(function (global) {
    'use strict';

    var VERSION = '3.12-1.00_release';
    var DEFAULT_BREAKPOINT = 680;
    var state = {
        wideMode: false,
        wideBreakpoint: DEFAULT_BREAKPOINT,
        activeTab: 'message'
    };

    if ('scrollRestoration' in global.history) {
        global.history.scrollRestoration = 'manual';
    }

    function byId(id) {
        return global.document.getElementById(id);
    }

    function isDarkScheme() {
        return global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    function isWideActive() {
        return state.wideMode && global.innerWidth >= state.wideBreakpoint;
    }

    function syncViewport() {
        var root = global.document.documentElement;
        root.classList.toggle('cui-wide', state.wideMode);
        root.classList.toggle('cui-wide-active', isWideActive());
        /* The wide layout always shows the message card, so its tab is the contacts
           list; the narrow layout has no persistent right pane to fall back to. */
        if (isWideActive() && state.activeTab === 'message') {
            applyTab('people');
        } else if (!isWideActive() && state.activeTab === 'people') {
            applyTab('message');
        } else {
            applyTab(state.activeTab);
        }
        if (typeof global.dispatchEvent === 'function' && typeof global.Event === 'function') {
            global.dispatchEvent(new global.Event('cui:viewportchange'));
        }
    }

    function setWideMode(enabled) {
        state.wideMode = Boolean(enabled);
        syncViewport();
        return state.wideMode;
    }

    /* The single piece of state the stylesheet reads: <html data-tab="...">.
       Visibility, the chip highlight and the floating button all follow from it. */
    function applyTab(tab) {
        state.activeTab = tab;
        global.document.documentElement.setAttribute('data-tab', tab);
        if (global.GAF && typeof global.GAF.setBottomActiveItem === 'function') {
            global.GAF.setBottomActiveItem('#' + tab + '-icon');
        }
    }

    function showTab(tab) {
        var root = global.document.documentElement;
        if (root) {
            root.scrollTop = 0;
            root.classList.add('cui-tabbed');
        }
        applyTab(tab);
    }

    function pageFadeOut() {
        /* Kept for compatibility: the stylesheet hides the panes now. */
    }

    function fo(id1, id2, time) {
        if (typeof global.fadeOut === 'function') {
            global.fadeOut(id1, time);
            global.fadeOut(id2, time);
        }
    }

    function message() {
        showTab('message');
    }

    function people() {
        showTab('people');
    }

    function settings() {
        showTab('settings');
    }

    function init(options) {
        options = options || {};
        if (typeof options.wideBreakpoint === 'number' && options.wideBreakpoint > 0) {
            state.wideBreakpoint = options.wideBreakpoint;
        }
        setWideMode(options.wideMode === true);
        if (options.tab === 'message' || options.tab === 'people' || options.tab === 'settings') {
            applyTab(options.tab);
        }
        return CUI;
    }

    /* Sets (px number) or clears (null) the top-bar title optical shift at runtime —
       handy for finding the right value on a given font stack:
       `CUI.setTitleShift(10000)` makes the title fly out of the bar if the rule is live. */
    function setTitleShift(px) {
        var root = global.document.documentElement;
        if (px === null || px === undefined) {
            root.style.removeProperty('--cui-topbar-title-shift');
        } else {
            root.style.setProperty('--cui-topbar-title-shift', px + 'px');
        }
    }

    /* Reports what the browser actually resolved for the top bar, so a misaligned
       title can be diagnosed without guessing: `CUI.measureTopBar()`. */
    function measureTopBar() {
        var doc = global.document;
        var pick = function (sel) {
            var el = doc.querySelector(sel);
            if (!el) return null;
            var r = el.getBoundingClientRect();
            var cs = global.getComputedStyle(el);
            return {
                rect: { top: +r.top.toFixed(2), bottom: +r.bottom.toFixed(2), height: +r.height.toFixed(2) },
                top: cs.top, position: cs.position, display: cs.display,
                alignItems: cs.alignItems, paddingTop: cs.paddingTop,
                fontFamily: cs.fontFamily, fontSize: cs.fontSize, lineHeight: cs.lineHeight
            };
        };
        return {
            viewport: { width: global.innerWidth, dpr: global.devicePixelRatio },
            shift: global.getComputedStyle(doc.documentElement).getPropertyValue('--cui-topbar-title-shift').trim() || '(default -1.5px)',
            webfontsLoaded: {
                googleSans: doc.fonts ? doc.fonts.check('23px "Google Sans"') : 'n/a',
                materialIcons: doc.fonts ? doc.fonts.check('24px "Material Icons"') : 'n/a'
            },
            bar: pick('ul.top'),
            menu: pick('ul.top a.menu'),
            title: pick('ul.top a.top')
        };
    }

    global.addEventListener('resize', syncViewport);
    if (global.document && global.document.readyState === 'loading') {
        global.document.addEventListener('DOMContentLoaded', function () {
            applyTab(state.activeTab);
        });
    }

    var CUI = {
        version: VERSION,
        init: init,
        setWideMode: setWideMode,
        isWideActive: isWideActive,
        showTab: showTab,
        activeTab: function () { return state.activeTab; },
        message: message,
        people: people,
        settings: settings,
        pageFadeOut: pageFadeOut,
        measureTopBar: measureTopBar,
        setTitleShift: setTitleShift,
        fo: fo
    };

    global.CUI = CUI;
    global.message = message;
    global.people = people;
    global.settings = settings;
    global.pageFadeOut = pageFadeOut;
    global.fo = fo;
})(window);
