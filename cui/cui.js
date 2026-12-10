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

    function setWideMode(enabled) {
        state.wideMode = Boolean(enabled);
        global.document.documentElement.classList.toggle('cui-wide', state.wideMode);
        syncFabPosition();
        return state.wideMode;
    }

    function syncFabPosition() {
        var fab = byId('add-icon');
        if (!fab) return;
        if (state.activeTab === 'message' && !isWideActive()) {
            fab.style.bottom = '-2px';
        } else {
            fab.style.bottom = '85px';
        }
    }

    function pageFadeOut() {
        var ppl = byId('people');
        var set = byId('settings');
        if (ppl) ppl.style.display = 'none';
        if (set) set.style.display = 'none';
    }

    function fo(id1, id2, time) {
        if (typeof global.fadeOut === 'function') {
            global.fadeOut(id1, time);
            global.fadeOut(id2, time);
        }
    }

    function setTabHighlights(activeId) {
        var activeBg = isDarkScheme() ? '#2c4e46' : 'rgb(185, 255, 237)';
        var ids = ['message-icon', 'people-icon', 'settings-icon'];
        for (var i = 0; i < ids.length; i++) {
            var el = byId(ids[i]);
            if (el) el.style.background = ids[i] === activeId ? activeBg : '#00000000';
        }
    }

    function showTab(tab) {
        state.activeTab = tab;
        var msg = byId('message');
        var ppl = byId('people');
        var set = byId('settings');
        var body = global.document.body;

        if (global.document.documentElement) {
            global.document.documentElement.scrollTop = 0;
        }

        if (tab === 'message') {
            if (body) body.classList.remove('wide-tab-settings');
            if (msg) msg.style.display = 'block';
            pageFadeOut();
            setTabHighlights('message-icon');
        } else if (tab === 'people') {
            if (body) body.classList.remove('wide-tab-settings');
            if (msg) msg.style.display = 'none';
            if (ppl) ppl.style.display = 'block';
            if (set) set.style.display = 'none';
            setTabHighlights('people-icon');
        } else if (tab === 'settings') {
            if (body) body.classList.add('wide-tab-settings');
            if (msg) msg.style.display = 'none';
            if (ppl) ppl.style.display = 'none';
            if (set) set.style.display = 'block';
            setTabHighlights('settings-icon');
        }

        syncFabPosition();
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

    global.addEventListener('resize', syncFabPosition);

    var CUI = {
        version: VERSION,
        init: init,
        setWideMode: setWideMode,
        isWideActive: isWideActive,
        showTab: showTab,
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
