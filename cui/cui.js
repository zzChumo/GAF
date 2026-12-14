/* ==========================================================================
   GS App Frame — ChatUI (CUI) Script Layer (depends on gaf/gaf.js)
   Version: 3.14-1.00_release | WTFPL v2
   ========================================================================== */
(function (global) {
    'use strict';

    var VERSION = '3.14-1.00_release';
    var DEFAULT_BREAKPOINT = 680;
    var state = {
        wideMode: false,
        wideBreakpoint: DEFAULT_BREAKPOINT,
        primaryTab: 'message',
        secondaryTab: 'people',
        activeTab: 'message'
    };

    if ('scrollRestoration' in global.history) {
        global.history.scrollRestoration = 'manual';
    }

    /* ---- Responsive Wide / Narrow Mode ----------------------------------- */
    function isWideActive() {
        return state.wideMode && global.innerWidth >= state.wideBreakpoint;
    }

    function syncViewport() {
        var root = global.document.documentElement;
        root.classList.toggle('cui-wide', state.wideMode);
        root.classList.toggle('cui-wide-active', isWideActive());
        /* The wide layout keeps the primary pane visible, so its active tab maps
           to the secondary pane; narrow mode falls back to the primary pane. */
        if (isWideActive() && state.activeTab === state.primaryTab) {
            applyTab(state.secondaryTab);
        } else if (!isWideActive() && state.activeTab === state.secondaryTab) {
            applyTab(state.primaryTab);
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

    /* ---- Tab Navigation (driven by <html data-tab="...">) -----------------
       Visibility, active bottom chip, and composer button position follow
       this single state attribute in cui/cui.css. */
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

    /* Legacy no-ops preserved for v2/v3 HTML compatibility. */
    function pageFadeOut() {}

    function fo(id1, id2, time) {
        if (typeof global.fadeOut === 'function') {
            global.fadeOut(id1, time);
            global.fadeOut(id2, time);
        }
    }

    /* ---- Lifecycle & Diagnostics ----------------------------------------- */
    function init(options) {
        options = options || {};
        if (typeof options.wideBreakpoint === 'number' && options.wideBreakpoint > 0) {
            state.wideBreakpoint = options.wideBreakpoint;
        }
        if (typeof options.primaryTab === 'string' && options.primaryTab) {
            state.primaryTab = options.primaryTab;
            if (!options.tab) state.activeTab = options.primaryTab;
        }
        if (typeof options.secondaryTab === 'string' && options.secondaryTab) {
            state.secondaryTab = options.secondaryTab;
        }
        setWideMode(options.wideMode === true);
        if (typeof options.tab === 'string' && options.tab) {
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
        pageFadeOut: pageFadeOut,
        measureTopBar: measureTopBar,
        setTitleShift: setTitleShift,
        fo: fo
    };

    global.CUI = CUI;
    global.pageFadeOut = pageFadeOut;
    global.fo = fo;
})(window);
