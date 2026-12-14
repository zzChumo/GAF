/* ==========================================================================
   GS App Frame (GAF) V3.14 — Core Script
   WTFPL v2
   ========================================================================== */
(function (global) {
    'use strict';

    var VERSION = '3.14';
    var fadeTimers = {};
    var navDrawerOpen = false;
    var currentAlert = null;
    var alertSeq = 0;
    var backdropSeq = 0;
    var inputSeq = 0;
    var openBackdrops = [];
    var pendingBackdrops = [];
    var activeAlertEntries = [];
    var navBackdrop = null;
    var alertObserverBound = false;
    var codeObserverBound = false;
    var codeObserver = null;
    var renderedCodeSpans = typeof WeakSet === 'function' ? new WeakSet() : null;
    var normalTitle = global.document ? global.document.title : '';
    var config = {
        pinnedNav: false,
        stickyTopbar: false,
        visibilityTitle: '应用摸鱼中...'
    };
    var visibilityBound = false;
    var scrollBound = false;
    var bottomBarBound = false;
    var pendingTopBars = [];
    var pendingBottomBars = [];
    var pendingSideNavs = [];
    var pendingCodeBlocks = [];
    var pendingInputs = [];
    var pendingBottomHidden = [];
    var pendingBottomActive = null;
    var pendingSideActive = null;
    var activeNavId = 'mySidenav';

    function byId(id) {
        return global.document.getElementById(id);
    }

    function isDarkScheme() {
        return global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    var nextFrame = global.requestAnimationFrame
        ? global.requestAnimationFrame.bind(global)
        : function (cb) { return global.setTimeout(function () { cb(Date.now()); }, 16); };
    var cancelFrame = global.cancelAnimationFrame
        ? global.cancelAnimationFrame.bind(global)
        : global.clearTimeout.bind(global);
    var nowMs = (global.performance && typeof global.performance.now === 'function')
        ? function () { return global.performance.now(); }
        : function () { return Date.now(); };

    function stopFade(key) {
        if (fadeTimers[key]) {
            cancelFrame(fadeTimers[key]);
            delete fadeTimers[key];
        }
    }

    function fadeIn(element, speed) {
        var el = typeof element === 'string' ? byId(element) : element;
        if (!el) return;
        var key = el.id || element;
        stopFade(key);
        if (el.style.opacity === '') {
            el.style.opacity = '0';
        }
        var from = parseFloat(el.style.opacity);
        if (isNaN(from)) from = 0;
        if (from >= 1) {
            el.style.opacity = '1';
            return;
        }
        var duration = (speed || 30) * 10 * (1 - from);
        var start = nowMs();
        function step(ts) {
            var progress = duration > 0 ? Math.max(0, Math.min(1, (ts - start) / duration)) : 1;
            el.style.opacity = String(from + (1 - from) * progress);
            if (progress < 1) {
                fadeTimers[key] = nextFrame(step);
            } else {
                el.style.opacity = '1';
                delete fadeTimers[key];
            }
        }
        fadeTimers[key] = nextFrame(step);
    }

    function fadeOut(element, speed, onDone) {
        var el = typeof element === 'string' ? byId(element) : element;
        if (!el) {
            if (onDone) onDone();
            return;
        }
        var key = el.id || element;
        stopFade(key);
        var from = el.style.opacity === ''
            ? parseFloat(global.getComputedStyle(el).opacity)
            : parseFloat(el.style.opacity);
        if (isNaN(from)) from = 1;
        if (from <= 0) {
            el.style.opacity = '0';
            if (onDone) onDone();
            return;
        }
        var duration = (speed || 30) * 10 * from;
        var start = nowMs();
        function step(ts) {
            var progress = duration > 0 ? Math.max(0, Math.min(1, (ts - start) / duration)) : 1;
            el.style.opacity = String(from * (1 - progress));
            if (progress < 1) {
                fadeTimers[key] = nextFrame(step);
            } else {
                el.style.opacity = '0';
                delete fadeTimers[key];
                if (onDone) onDone();
            }
        }
        fadeTimers[key] = nextFrame(step);
    }

    function getSideNavEl(id) {
        var doc = global.document;
        if (!doc) return null;
        return byId(id || activeNavId || 'mySidenav') || doc.querySelector('.sidenav');
    }

    function isNavOpen() {
        var nav = getSideNavEl();
        if (!nav) return false;
        if (config.pinnedNav && global.document.documentElement.clientWidth > 800) {
            return false;
        }
        return navDrawerOpen || nav.style.left === '0px' || nav.style.left === '0';
    }

    function getNavBackdrop() {
        if (!navBackdrop) {
            navBackdrop = backdrop({
                open: false,
                removeOnClose: false,
                zIndex: 114515,
                fadeInSpeed: 20,
                fadeOutSpeed: 10,
                closeOnClick: false,
                closeOnEsc: false,
                onClick: function () {
                    closeNav();
                },
                onClose: function () {
                    if (navDrawerOpen) closeNav();
                }
            });
        }
        return navBackdrop;
    }

    function openNav() {
        var nav = getSideNavEl();
        navDrawerOpen = true;
        getNavBackdrop().open();
        if (nav) {
            nav.style.left = '0';
        }
    }

    function closeNav() {
        var nav = getSideNavEl();
        navDrawerOpen = false;
        if (nav) {
            nav.style.left = '-260px';
        }
        if (navBackdrop) {
            navBackdrop.close();
        } else {
            fadeOut('alertground', 10, function () {
                var ground = byId('alertground');
                if (ground && !navDrawerOpen) ground.style.display = 'none';
            });
        }
    }

    function toggleNav() {
        if (isNavOpen()) {
            closeNav();
            return false;
        }
        openNav();
        return true;
    }

    /* ---- Backdrops (unlimited JS-declared instances) ------------------------
     *
     *   var mask = GAF.backdrop({ zIndex: 114515, onClick: fn });
     *   var lazy = GAF.backdrop({ open: false, background: 'rgba(0,0,0,0.5)' });
     *   lazy.open();
     *   GAF.backdrop.closeAll();
     * --------------------------------------------------------------------- */
    function backdrop(options) {
        options = options || {};
        var doc = global.document;
        var el = doc.createElement('div');
        var classes = ['gaf-backdrop'];
        if (options.className) classes.push(options.className);
        el.className = classes.join(' ');
        el.id = options.id || ('gaf-backdrop-' + (++backdropSeq));
        el.style.display = 'none';
        el.style.opacity = '0';
        if (options.zIndex !== undefined && options.zIndex !== null) {
            el.style.zIndex = String(options.zIndex);
        }
        if (options.background) {
            el.style.background = options.background;
        }

        var opened = false;
        var destroyed = false;
        var autoOpen = options.open !== false;
        var removeOnClose = options.removeOnClose !== undefined
            ? Boolean(options.removeOnClose)
            : autoOpen;
        var closeOnClick = options.closeOnClick !== false;
        var closeOnEsc = options.closeOnEsc !== false;
        var fadeInSpeed = typeof options.fadeInSpeed === 'number'
            ? options.fadeInSpeed
            : (typeof options.speed === 'number' ? options.speed : 20);
        var fadeOutSpeed = typeof options.fadeOutSpeed === 'number'
            ? options.fadeOutSpeed
            : (typeof options.speed === 'number' ? options.speed : 15);

        function resolveContainer() {
            var c = options.container;
            if (typeof c === 'string') return doc.querySelector(c);
            return c || doc.body;
        }

        function removeFromOpenList() {
            var idx = openBackdrops.indexOf(ctrl);
            if (idx !== -1) openBackdrops.splice(idx, 1);
        }

        function mount() {
            if (destroyed) return false;
            var parent = resolveContainer();
            if (!parent) return false;
            if (!el.parentNode) {
                parent.appendChild(el);
            }
            return true;
        }

        function queuePending(show) {
            for (var i = 0; i < pendingBackdrops.length; i++) {
                if (pendingBackdrops[i].ctrl === ctrl) {
                    pendingBackdrops[i].show = show;
                    return;
                }
            }
            pendingBackdrops.push({ ctrl: ctrl, mount: mount, show: show });
        }

        function open() {
            if (destroyed) return ctrl;
            if (!mount()) {
                if (doc.readyState === 'loading') {
                    queuePending(true);
                }
                return ctrl;
            }
            opened = true;
            removeFromOpenList();
            openBackdrops.push(ctrl);
            if (el.style.display !== 'block') {
                el.style.opacity = '0';
                el.style.display = 'block';
            }
            fadeIn(el, fadeInSpeed);
            if (typeof options.onOpen === 'function') {
                options.onOpen(ctrl);
            }
            return ctrl;
        }

        function finishClose() {
            if (opened) return;
            el.style.display = 'none';
            if (removeOnClose && el.parentNode) {
                el.parentNode.removeChild(el);
            }
            if (typeof options.onClose === 'function') {
                options.onClose(ctrl);
            }
        }

        function close(immediate) {
            if (destroyed) return ctrl;
            opened = false;
            removeFromOpenList();
            stopFade(el.id);
            if (immediate) {
                el.style.opacity = '0';
                finishClose();
            } else {
                fadeOut(el, fadeOutSpeed, finishClose);
            }
            return ctrl;
        }

        function toggle() {
            return opened ? close() : open();
        }

        function setZIndex(z) {
            if (z === null || z === undefined) {
                el.style.removeProperty('z-index');
            } else {
                el.style.zIndex = String(z);
            }
            return ctrl;
        }

        function destroy() {
            if (destroyed) return;
            opened = false;
            destroyed = true;
            removeFromOpenList();
            stopFade(el.id);
            if (el.parentNode) el.parentNode.removeChild(el);
        }

        var ctrl = {
            el: el,
            open: open,
            close: close,
            toggle: toggle,
            isOpen: function () { return opened; },
            closeOnEsc: closeOnEsc,
            setZIndex: setZIndex,
            destroy: destroy
        };

        el.addEventListener('click', function (ev) {
            if (typeof options.onClick === 'function') {
                options.onClick(ev, ctrl);
            }
            if (closeOnClick && !ev.defaultPrevented) {
                close();
            }
        });

        if (autoOpen) {
            open();
        } else if (!mount() && doc.readyState === 'loading') {
            queuePending(false);
        }

        return ctrl;
    }

    function closeAllBackdrops(immediate) {
        var list = openBackdrops.slice();
        for (var i = list.length - 1; i >= 0; i--) {
            list[i].close(immediate);
        }
    }

    backdrop.closeAll = closeAllBackdrops;

    function flushPendingBackdrops() {
        while (pendingBackdrops.length) {
            var entry = pendingBackdrops.shift();
            if (entry.show) {
                entry.ctrl.open();
            } else {
                entry.mount();
            }
        }
    }

    /* ---- Backdrop & dialogs -------------------------------------------------
     * Dialogs are built from JavaScript, so pages never carry alert markup:
     *
     *   GAF.alert({ title: '关于', text: '纯文本', buttons: [{ text: '关闭' }] });
     *   GAF.alert({ title: '提示', html: '<strong>富文本</strong>', onClose: fn });
     *
     * Pass a string instead of an object for a one-line dialog:
     *   GAF.alert('出错了');
     * --------------------------------------------------------------------- */

    function isInDocument(el) {
        if (!el) return false;
        if (typeof el.isConnected === 'boolean') return el.isConnected;
        return Boolean(el.parentNode);
    }

    function isAlertVisible(el) {
        if (!isInDocument(el)) return false;
        if (el.hasAttribute && el.hasAttribute('hidden')) return false;
        if (el.style && el.style.display === 'none') return false;
        if (typeof global.getComputedStyle === 'function') {
            return global.getComputedStyle(el).display !== 'none';
        }
        return true;
    }

    function nextAlertZBase() {
        if (!activeAlertEntries.length) return 114517;
        return activeAlertEntries[activeAlertEntries.length - 1].zBase + 2;
    }

    function attachAlertBackdrop(el, onDismiss) {
        if (!el) return null;
        if (el._gafBackdrop && el._gafBackdrop.isOpen()) {
            return el._gafBackdrop;
        }
        var zBase = nextAlertZBase();
        el.style.zIndex = String(zBase + 1);
        var layer = backdrop({
            zIndex: zBase,
            fadeInSpeed: 20,
            fadeOutSpeed: 15,
            removeOnClose: true,
            closeOnClick: false,
            closeOnEsc: false,
            onClick: function () {
                if (typeof onDismiss === 'function') {
                    onDismiss();
                } else {
                    detachAlertBackdrop(el);
                    fadeOut(el, 15, function () {
                        el.style.display = 'none';
                    });
                }
            }
        });
        var entry = { el: el, backdrop: layer, closeFn: onDismiss, zBase: zBase };
        el._gafBackdrop = layer;
        el._gafAlertEntry = entry;
        activeAlertEntries.push(entry);
        return layer;
    }

    function detachAlertBackdrop(el, immediate) {
        if (!el) return;
        var entry = el._gafAlertEntry;
        if (entry) {
            var idx = activeAlertEntries.indexOf(entry);
            if (idx !== -1) activeAlertEntries.splice(idx, 1);
            delete el._gafAlertEntry;
        }
        if (el._gafBackdrop) {
            var layer = el._gafBackdrop;
            delete el._gafBackdrop;
            layer.close(immediate);
        }
    }

    function syncAlertElement(node) {
        if (!node || node.nodeType !== 1 || !node.classList || !node.classList.contains('gafalert')) {
            return;
        }
        if (isAlertVisible(node)) {
            if (!node._gafBackdrop) {
                attachAlertBackdrop(node, node.id ? function () { alertClose(node.id); } : null);
            }
        } else if (node._gafBackdrop) {
            detachAlertBackdrop(node);
        }
    }

    function observeAlerts() {
        var doc = global.document;
        if (alertObserverBound || !doc || !doc.body) return;
        alertObserverBound = true;
        var existing = doc.querySelectorAll('.gafalert');
        for (var i = 0; i < existing.length; i++) {
            syncAlertElement(existing[i]);
        }
        if (typeof global.MutationObserver !== 'function') return;
        var observer = new global.MutationObserver(function (mutations) {
            for (var m = 0; m < mutations.length; m++) {
                var rec = mutations[m];
                if (rec.type === 'attributes') {
                    syncAlertElement(rec.target);
                } else if (rec.type === 'childList') {
                    for (var a = 0; a < rec.addedNodes.length; a++) {
                        var added = rec.addedNodes[a];
                        syncAlertElement(added);
                        if (added && added.querySelectorAll) {
                            var nested = added.querySelectorAll('.gafalert');
                            for (var n = 0; n < nested.length; n++) syncAlertElement(nested[n]);
                        }
                    }
                    for (var r = 0; r < rec.removedNodes.length; r++) {
                        var removed = rec.removedNodes[r];
                        if (removed && removed._gafBackdrop) detachAlertBackdrop(removed, true);
                        if (removed && removed.querySelectorAll) {
                            var nestedRem = removed.querySelectorAll('.gafalert');
                            for (var k = 0; k < nestedRem.length; k++) {
                                if (nestedRem[k]._gafBackdrop) detachAlertBackdrop(nestedRem[k], true);
                            }
                        }
                    }
                }
            }
        });
        observer.observe(doc.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'class', 'hidden']
        });
    }

    function makeButton(label, onClick) {
        var link = global.document.createElement('a');
        link.textContent = label || '关闭';
        link.setAttribute('role', 'button');
        link.addEventListener('pointerdown', function (ev) {
            if (typeof global.ripplet === 'function') global.ripplet(ev);
        });
        link.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            if (typeof onClick === 'function') onClick(ev);
        });
        return link;
    }

    function alert(options) {
        if (typeof options === 'string') options = { text: options };
        options = options || {};

        if (currentAlert && !options.stack) currentAlert.close(true);

        var doc = global.document;
        var el = doc.createElement('div');
        el.className = 'gafalert';
        el.id = 'gafalert-' + (++alertSeq);
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.style.display = 'none';
        el.style.opacity = 0;

        if (options.title) {
            var title = doc.createElement('div');
            title.className = 'gafalert-title';
            title.textContent = options.title;
            el.appendChild(title);
        }

        var body = doc.createElement('p');
        if (options.html) {
            body.innerHTML = options.html;
        } else {
            body.textContent = options.text || '';
        }
        el.appendChild(body);

        var bar = doc.createElement('div');
        bar.className = 'alerta';
        var buttons = (options.buttons && options.buttons.length)
            ? options.buttons
            : [{ text: options.closeText || '关闭' }];
        for (var i = 0; i < buttons.length; i++) {
            bar.appendChild(makeButton(buttons[i].text, (function (spec) {
                return function (ev) {
                    if (typeof spec.onClick === 'function') spec.onClick(ev);
                    api.close();
                };
            })(buttons[i])));
        }
        el.appendChild(bar);

        doc.body.appendChild(el);

        var closed = false;
        var api = {
            el: el,
            backdrop: null,
            close: function (immediate) {
                if (closed) return;
                closed = true;
                if (currentAlert === api) currentAlert = null;
                detachAlertBackdrop(el, immediate);
                var finish = function () {
                    if (el.parentNode) el.parentNode.removeChild(el);
                    if (typeof options.onClose === 'function') options.onClose();
                };
                if (immediate) {
                    finish();
                } else {
                    fadeOut(el, 15, finish);
                }
            }
        };

        api.backdrop = attachAlertBackdrop(el, function () {
            api.close();
        });
        el.style.display = 'block';
        fadeIn(el, 20);

        currentAlert = api;
        return api;
    }

    /* Legacy API for alerts that are declared as markup in the page. */
    function alertOpen(id) {
        var dlg = typeof id === 'string' ? byId(id) : id;
        if (!dlg) return;
        attachAlertBackdrop(dlg, function () {
            alertClose(dlg);
        });
        dlg.style.display = 'block';
        fadeIn(dlg, 20);
    }

    function alertClose(id) {
        var dlg = typeof id === 'string' ? byId(id) : id;
        if (!dlg) return;
        detachAlertBackdrop(dlg);
        fadeOut(dlg, 15, function () {
            dlg.style.display = 'none';
        });
    }

    function alertSideClose(id) {
        alertClose(id);
    }

    function backdropClick() {
        if (activeAlertEntries.length) {
            var topAlert = activeAlertEntries[activeAlertEntries.length - 1];
            if (typeof topAlert.closeFn === 'function') {
                topAlert.closeFn();
            } else {
                detachAlertBackdrop(topAlert.el);
                fadeOut(topAlert.el, 15, function () {
                    topAlert.el.style.display = 'none';
                });
            }
            return;
        }
        if (currentAlert) {
            currentAlert.close();
            return;
        }
        var alerts = global.document.querySelectorAll('.gafalert');
        for (var i = 0; i < alerts.length; i++) {
            if (global.getComputedStyle(alerts[i]).display !== 'none') {
                alertClose(alerts[i]);
                return;
            }
        }
        if (isNavOpen()) {
            closeNav();
        }
    }

    function bindVisibility() {
        if (visibilityBound || !config.visibilityTitle) return;
        visibilityBound = true;
        normalTitle = global.document.title;
        global.document.addEventListener('visibilitychange', function () {
            if (!config.visibilityTitle) return;
            if (global.document.visibilityState === 'hidden') {
                normalTitle = global.document.title;
                global.document.title = config.visibilityTitle;
            } else {
                global.document.title = normalTitle;
            }
        });
    }

    function bindStickyTopbar() {
        if (scrollBound || !config.stickyTopbar) return;
        scrollBound = true;
        var selector = typeof config.stickyTopbar === 'string' ? config.stickyTopbar : '#topul, ul.top';
        global.addEventListener('scroll', function () {
            var topul = global.document.querySelector(selector);
            if (!topul) return;
            if (global.document.documentElement.scrollTop > 45) {
                topul.style.background = isDarkScheme() ? '#444949' : '#d5f6f1';
                topul.style.boxShadow = '0px 3px  3px #00000066';
            } else {
                topul.style.background = isDarkScheme() ? '#333' : '#fff';
                topul.style.boxShadow = '0px 3px  3px #00000000';
            }
        });
    }

    function bindBackdropAndJquery() {
        var ground = byId('alertground');
        if (ground && !ground._gafBound && !ground.getAttribute('onclick')) {
            ground._gafBound = true;
            ground.addEventListener('click', backdropClick);
        }
        global.document.addEventListener('keydown', function (ev) {
            if (ev.key !== 'Escape' && ev.keyCode !== 27) return;
            if (activeAlertEntries.length) {
                var topAlert = activeAlertEntries[activeAlertEntries.length - 1];
                if (typeof topAlert.closeFn === 'function') {
                    topAlert.closeFn();
                } else {
                    detachAlertBackdrop(topAlert.el);
                    fadeOut(topAlert.el, 15, function () {
                        topAlert.el.style.display = 'none';
                    });
                }
                return;
            }
            if (currentAlert) {
                currentAlert.close();
                return;
            }
            for (var i = openBackdrops.length - 1; i >= 0; i--) {
                if (openBackdrops[i].closeOnEsc) {
                    openBackdrops[i].close();
                    return;
                }
            }
            if (isNavOpen()) {
                closeNav();
            }
        });
        if (typeof global.$ !== 'undefined') {
            global.$(global.document).ready(function () {
                global.$('#flip').click(function () {
                    global.$('#panel').slideToggle('slow');
                });
            });
        }
    }

    function init(options) {
        options = options || {};
        if (typeof options.pinnedNav === 'boolean') {
            config.pinnedNav = options.pinnedNav;
            global.document.documentElement.classList.toggle('gaf-pinned-nav', config.pinnedNav);
        }
        if ('stickyTopbar' in options) {
            config.stickyTopbar = options.stickyTopbar;
        }
        if ('visibilityTitle' in options) {
            config.visibilityTitle = options.visibilityTitle;
        }
        bindVisibility();
        bindStickyTopbar();
        if (options.sideNav) {
            sideNav(options.sideNav);
        }
        if (options.topBar) {
            topBar(options.topBar);
        }
        if (options.bottomBar) {
            bottomBar(options.bottomBar);
        }
        if (options.hiddenBottomItems) {
            setBottomItemHidden(options.hiddenBottomItems, true);
        }
        if (options.activeBottomItem !== undefined) {
            setBottomActiveItem(options.activeBottomItem);
        }
        if (options.backdrops && options.backdrops.length) {
            for (var i = 0; i < options.backdrops.length; i++) {
                backdrop(options.backdrops[i]);
            }
        }
        if (options.codeBlock) {
            codeBlock(options.codeBlock);
        }
        if (options.codeBlocks && options.codeBlocks.length) {
            for (var j = 0; j < options.codeBlocks.length; j++) {
                codeBlock(options.codeBlocks[j]);
            }
        }
        if (options.input || options.gafInput) {
            gafInput(options.input || options.gafInput);
        }
        var inputList = options.inputs || options.gafInputs;
        if (inputList && inputList.length) {
            for (var k = 0; k < inputList.length; k++) {
                gafInput(inputList[k]);
            }
        }
        return GAF;
    }

    function normalizeTopBarSpec(optionsOrTitle) {
        if (typeof optionsOrTitle === 'string') {
            return { title: optionsOrTitle };
        }
        if (Array.isArray(optionsOrTitle)) {
            return { items: optionsOrTitle };
        }
        return optionsOrTitle || {};
    }

    function makeTopItem(doc, spec, asAction) {
        var item = typeof spec === 'string'
            ? (asAction ? (spec === 'menu' ? { type: 'menu' } : { icon: spec }) : { type: 'title', text: spec })
            : (spec || {});
        var li = doc.createElement('li');
        li.className = item.liClassName ? ('top ' + item.liClassName) : 'top';

        var link = doc.createElement('a');
        if (item.id) link.id = item.id;

        if (item.type === 'title' || (!item.icon && !item.type && ('title' in item || 'text' in item))) {
            link.className = item.className ? ('top ' + item.className) : 'top';
            var span = doc.createElement('span');
            span.textContent = item.text !== undefined ? item.text : (item.title || '');
            link.appendChild(span);
            li.appendChild(link);
            return { li: li, link: link, isTitle: true };
        }

        var isMenu = item.type === 'menu';
        var classes = ['menu', 'material-iconstop'];
        if (item.className) classes = [item.className];
        link.className = classes.join(' ');
        if (item.href) {
            link.setAttribute('href', item.href);
        } else {
            link.setAttribute('role', 'button');
        }
        if (item.title) link.title = item.title;
        if (item.ariaLabel) link.setAttribute('aria-label', item.ariaLabel);
        link.textContent = item.icon || (isMenu ? 'menu' : (item.text || item.label || ''));

        if (item.ripple !== false) {
            link.addEventListener('pointerdown', function (ev) {
                if (typeof global.ripplet === 'function') global.ripplet(ev);
            });
        }
        var handler = item.onClick || item.click || item.onclick || (isMenu ? openNav : null);
        if (typeof handler === 'function') {
            link.addEventListener('click', function (ev) {
                if (!item.href) ev.preventDefault();
                handler.call(link, ev);
            });
        }
        li.appendChild(link);
        return { li: li, link: link, isTitle: false };
    }

    function mountTopBar(spec, controller) {
        var doc = global.document;
        if (!doc) return;
        var container = spec.container;
        if (typeof container === 'string') container = doc.querySelector(container);
        if (!container) container = doc.body;
        if (!container) return;

        var existing = spec.replace !== false ? container.querySelector('#topul, ul.top') : null;
        var ul = existing || doc.createElement('ul');
        ul.className = spec.className ? ('top ' + spec.className) : 'top';
        if (spec.id) ul.id = spec.id;
        while (ul.firstChild) ul.removeChild(ul.firstChild);

        var itemSpecs = [];
        if (Array.isArray(spec.items)) {
            for (var k = 0; k < spec.items.length; k++) {
                itemSpecs.push({ spec: spec.items[k], asAction: false });
            }
        } else {
            var actions = Array.isArray(spec.actions) ? spec.actions : [];
            for (var a = 0; a < actions.length; a++) {
                if (!actions[a] || !actions[a].afterTitle) {
                    itemSpecs.push({ spec: actions[a], asAction: true });
                }
            }
            if (spec.title !== undefined && spec.title !== null) {
                itemSpecs.push({ spec: { type: 'title', text: spec.title }, asAction: false });
            }
            for (var b = 0; b < actions.length; b++) {
                if (actions[b] && actions[b].afterTitle) {
                    itemSpecs.push({ spec: actions[b], asAction: true });
                }
            }
        }

        var builtLinks = [];
        for (var i = 0; i < itemSpecs.length; i++) {
            var built = makeTopItem(doc, itemSpecs[i].spec, itemSpecs[i].asAction);
            ul.appendChild(built.li);
            builtLinks.push(built.link);
        }

        if (!existing) {
            if (spec.prepend !== false && container.firstChild) {
                container.insertBefore(ul, container.firstChild);
            } else {
                container.appendChild(ul);
            }
        }

        controller.el = ul;
        controller.items = builtLinks;
    }

    /* Declare or replace the top bar from JS while keeping static HTML
       <#topul> / <ul class="top"> markup fully supported. */
    function topBar(optionsOrTitle) {
        var spec = normalizeTopBarSpec(optionsOrTitle);
        var controller = {
            el: null,
            items: [],
            setTitle: function (text) {
                if (!controller.el) {
                    spec.title = text;
                    return controller;
                }
                var span = controller.el.querySelector('a.top > span');
                if (span) span.textContent = text;
                return controller;
            },
            remove: function () {
                if (controller.el && controller.el.parentNode) {
                    controller.el.parentNode.removeChild(controller.el);
                }
                controller.el = null;
                controller.items = [];
            }
        };

        if (global.document && global.document.body && (typeof spec.container !== 'string' || global.document.readyState !== 'loading')) {
            mountTopBar(spec, controller);
        } else {
            pendingTopBars.push({ spec: spec, controller: controller });
        }
        return controller;
    }

    function flushPendingTopBars() {
        while (pendingTopBars.length) {
            var entry = pendingTopBars.shift();
            mountTopBar(entry.spec, entry.controller);
        }
    }

    function normalizeBottomBarSpec(optionsOrItems) {
        if (Array.isArray(optionsOrItems)) {
            return { items: optionsOrItems };
        }
        return optionsOrItems || {};
    }

    function makeBottomItem(doc, spec) {
        var item = typeof spec === 'string' ? { icon: spec } : (spec || {});
        var link = doc.createElement('a');
        var classes = ['material-iconstop'];
        if (item.className) classes.push(item.className);
        link.className = classes.join(' ');
        if (item.id) link.id = item.id;
        if (item.href) {
            link.setAttribute('href', item.href);
        } else {
            link.setAttribute('role', 'button');
        }
        if (item.title) link.title = item.title;
        if (item.ariaLabel) link.setAttribute('aria-label', item.ariaLabel);
        link.textContent = item.icon || item.text || item.label || '';

        if (item.ripple !== false) {
            link.addEventListener('pointerdown', function (ev) {
                if (typeof global.ripplet === 'function') global.ripplet(ev);
            });
        }
        var handler = item.onClick || item.click || item.onclick;
        link.addEventListener('click', function (ev) {
            if (!item.href) ev.preventDefault();
            setBottomActiveItem(link);
            if (typeof handler === 'function') {
                handler.call(link, ev);
            }
        });
        if (item.hidden) {
            applyBottomItemHidden(link, true);
        }
        return link;
    }

    function getBarItems(bar) {
        if (!bar) return [];
        var list = bar.querySelectorAll('li.bottom > a');
        if (!list.length) list = bar.querySelectorAll('a');
        return Array.prototype.slice.call(list);
    }

    function findBarForItem(el) {
        var cur = el;
        while (cur && cur.nodeType === 1) {
            if (cur.tagName === 'UL' && cur.classList && cur.classList.contains('bottom')) {
                return cur;
            }
            cur = cur.parentNode;
        }
        return global.document ? global.document.querySelector('ul.bottom') : null;
    }

    function pickDefaultBottomItem(items) {
        for (var i = 0; i < items.length; i++) {
            if (!items[i].classList.contains('gaf-hidden') && !items[i].hasAttribute('hidden')) {
                return items[i];
            }
        }
        return items[0] || null;
    }

    function activateBottomElement(el) {
        if (!el) return;
        var bar = findBarForItem(el);
        var items = getBarItems(bar);
        for (var i = 0; i < items.length; i++) {
            items[i].classList.remove('gaf-bottom-active');
            items[i].removeAttribute('aria-current');
        }
        el.classList.add('gaf-bottom-active');
        el.setAttribute('aria-current', 'page');
    }

    function setBottomActiveItem(target) {
        if (target === false || target === null) {
            pendingBottomActive = target;
            var doc = global.document;
            var bar = doc && doc.querySelector('ul.bottom');
            var items = getBarItems(bar);
            for (var i = 0; i < items.length; i++) {
                items[i].classList.remove('gaf-bottom-active');
                items[i].removeAttribute('aria-current');
            }
            return GAF;
        }
        var found = resolveBottomItems(target);
        if (!found.length) {
            if (global.document && global.document.readyState === 'loading') {
                pendingBottomActive = target;
            }
            return GAF;
        }
        pendingBottomActive = null;
        activateBottomElement(found[0]);
        return GAF;
    }

    function mountBottomBar(spec, controller) {
        var doc = global.document;
        if (!doc) return;
        var container = spec.container;
        if (typeof container === 'string') container = doc.querySelector(container);
        if (!container) container = doc.body;
        if (!container) return;

        var existing = spec.replace !== false ? container.querySelector('ul.bottom') : null;
        var ul = existing || doc.createElement('ul');
        ul.className = 'bottom';
        while (ul.firstChild) ul.removeChild(ul.firstChild);

        var li = doc.createElement('li');
        li.className = 'bottom';
        var rawItems = Array.isArray(spec.items) ? spec.items : [];
        var built = [];
        var declaredActive = null;
        for (var i = 0; i < rawItems.length; i++) {
            var raw = rawItems[i];
            var node = makeBottomItem(doc, raw);
            if (raw && typeof raw === 'object' && raw.active) {
                declaredActive = node;
            }
            li.appendChild(node);
            built.push(node);
        }
        ul.appendChild(li);
        if (!existing) container.appendChild(ul);

        controller.el = ul;
        controller.list = li;
        controller.items = built;

        if (spec.hidden) {
            setBottomItemHidden(spec.hidden, true);
        }
        flushPendingBottomHidden();

        if (declaredActive) {
            activateBottomElement(declaredActive);
        } else if (spec.active !== undefined) {
            if (spec.active !== false && spec.active !== null) {
                if (typeof spec.active === 'number' && built[spec.active]) {
                    activateBottomElement(built[spec.active]);
                } else {
                    setBottomActiveItem(spec.active);
                }
            }
        } else if (pendingBottomActive !== null) {
            if (pendingBottomActive !== false) {
                var pending = pendingBottomActive;
                pendingBottomActive = null;
                setBottomActiveItem(pending);
            }
        } else if (built.length) {
            var def = pickDefaultBottomItem(built);
            if (def) activateBottomElement(def);
        }
    }

    /* Declare or replace the bottom navigation bar from JS while keeping
       static HTML <ul class="bottom"> markup fully supported. */
    function bottomBar(optionsOrItems) {
        var spec = normalizeBottomBarSpec(optionsOrItems);
        var controller = {
            el: null,
            list: null,
            items: [],
            setItemHidden: function (target, hidden) {
                return setBottomItemHidden(target, hidden);
            },
            hideItem: function (target) {
                return hideBottomItem(target);
            },
            showItem: function (target) {
                return showBottomItem(target);
            },
            remove: function () {
                if (controller.el && controller.el.parentNode) {
                    controller.el.parentNode.removeChild(controller.el);
                }
                controller.el = null;
                controller.list = null;
                controller.items = [];
            }
        };

        if (global.document && global.document.body && (typeof spec.container !== 'string' || global.document.readyState !== 'loading')) {
            mountBottomBar(spec, controller);
        } else {
            pendingBottomBars.push({ spec: spec, controller: controller });
        }
        return controller;
    }

    function flushPendingBottomBars() {
        while (pendingBottomBars.length) {
            var entry = pendingBottomBars.shift();
            mountBottomBar(entry.spec, entry.controller);
        }
    }

    function normalizeSideNavSpec(optionsOrItems) {
        if (Array.isArray(optionsOrItems)) {
            return { items: optionsOrItems };
        }
        return optionsOrItems || {};
    }

    function makeSideImage(doc, spec) {
        var imgSpec = typeof spec === 'string' ? { src: spec } : (spec || {});
        var wrap = doc.createElement('div');
        wrap.className = imgSpec.className ? ('sidenavimage ' + imgSpec.className) : 'sidenavimage';
        var img = doc.createElement('img');
        img.src = imgSpec.src || '';
        img.alt = imgSpec.alt !== undefined ? imgSpec.alt : 'icon';
        if (imgSpec.width !== false) {
            img.setAttribute('width', imgSpec.width || '40%');
        }
        if (imgSpec.imgClassName) img.className = imgSpec.imgClassName;
        if (imgSpec.rounded) img.style.borderRadius = '500px';
        wrap.appendChild(img);
        return wrap;
    }

    function makeSideTitle(doc, spec) {
        var titleSpec = typeof spec === 'string' ? { text: spec } : (spec || {});
        var el = doc.createElement('a');
        el.className = titleSpec.className ? ('sidenav1 ' + titleSpec.className) : 'sidenav1';
        if (titleSpec.id) el.id = titleSpec.id;
        el.textContent = titleSpec.text !== undefined ? titleSpec.text : (titleSpec.title || '');
        return el;
    }

    function makeSideNavItem(doc, spec, defaultCloseOnClick) {
        var item = typeof spec === 'string'
            ? (spec === '---' || spec === '<hr>'
                ? { type: 'divider' }
                : (spec === '<br>' ? { type: 'spacer' } : { text: spec }))
            : (spec || {});

        if (item.type === 'divider') {
            return { el: doc.createElement('hr'), isAction: false };
        }
        if (item.type === 'spacer') {
            return { el: doc.createElement('br'), isAction: false };
        }
        if (item.type === 'title') {
            return { el: makeSideTitle(doc, item), isAction: false };
        }
        if (item.type === 'image' || item.type === 'header') {
            return { el: makeSideImage(doc, item), isAction: false };
        }

        var link = doc.createElement('a');
        if (item.id) link.id = item.id;
        if (item.className) link.className = item.className;
        if (item.active) {
            link.classList.add('gaf-side-active');
            link.setAttribute('aria-current', 'page');
        }
        if (item.href) {
            link.setAttribute('href', item.href);
        } else {
            link.setAttribute('role', 'button');
        }
        if (item.title) link.title = item.title;
        if (item.ariaLabel) link.setAttribute('aria-label', item.ariaLabel);

        var label = item.text !== undefined ? item.text : (item.label || '');
        if (item.icon) {
            var iconEl = doc.createElement('div');
            iconEl.className = 'material-icons';
            iconEl.textContent = item.icon;
            link.appendChild(iconEl);
            if (label) {
                link.appendChild(doc.createTextNode('\u00a0\u00a0' + label));
            }
        } else {
            link.textContent = label;
        }

        if (item.ripple !== false) {
            link.addEventListener('pointerdown', function (ev) {
                if (typeof global.ripplet === 'function') global.ripplet(ev);
            });
        }
        var handler = item.onClick || item.click || item.onclick;
        var shouldClose = item.closeOnClick !== undefined ? Boolean(item.closeOnClick) : defaultCloseOnClick;
        if (typeof handler === 'function' || shouldClose || !item.href) {
            link.addEventListener('click', function (ev) {
                if (!item.href) ev.preventDefault();
                if (typeof handler === 'function') {
                    handler.call(link, ev);
                }
                if (shouldClose) {
                    closeNav();
                }
            });
        }
        return { el: link, isAction: true };
    }

    function getSideNavItems(nav) {
        if (!nav) return [];
        var list = nav.querySelectorAll('a:not(.closebtn):not(.sidenav1)');
        return Array.prototype.slice.call(list);
    }

    function resolveSideNavItems(target) {
        var doc = global.document;
        if (!doc || target === null || target === undefined) return [];
        if (target.nodeType === 1) return [target];
        var nav = getSideNavEl();
        if (typeof target === 'number') {
            var items = getSideNavItems(nav);
            return items[target] ? [items[target]] : [];
        }
        if (typeof target === 'string') {
            var el = byId(target);
            if (el) return [el];
            if (nav) {
                try {
                    var scoped = nav.querySelectorAll(target);
                    if (scoped.length) return Array.prototype.slice.call(scoped);
                } catch (e) {}
            }
            try {
                return Array.prototype.slice.call(doc.querySelectorAll(target));
            } catch (e) {
                return [];
            }
        }
        if (typeof target.length === 'number') {
            var out = [];
            for (var i = 0; i < target.length; i++) {
                out = out.concat(resolveSideNavItems(target[i]));
            }
            return out;
        }
        return [];
    }

    function activateSideElement(el) {
        if (!el) return;
        var nav = (el.closest ? el.closest('.sidenav') : null) || getSideNavEl();
        var items = getSideNavItems(nav);
        for (var i = 0; i < items.length; i++) {
            items[i].classList.remove('gaf-side-active');
            items[i].removeAttribute('aria-current');
        }
        el.classList.add('gaf-side-active');
        el.setAttribute('aria-current', 'page');
    }

    function setSideActiveItem(target) {
        if (target === false || target === null) {
            pendingSideActive = target;
            var items = getSideNavItems(getSideNavEl());
            for (var i = 0; i < items.length; i++) {
                items[i].classList.remove('gaf-side-active');
                items[i].removeAttribute('aria-current');
            }
            return GAF;
        }
        var found = resolveSideNavItems(target);
        if (!found.length) {
            if (global.document && global.document.readyState === 'loading') {
                pendingSideActive = target;
            }
            return GAF;
        }
        pendingSideActive = null;
        activateSideElement(found[0]);
        return GAF;
    }

    function mountSideNav(spec, controller) {
        var doc = global.document;
        if (!doc) return;
        if (typeof spec.pinned === 'boolean') {
            config.pinnedNav = spec.pinned;
            doc.documentElement.classList.toggle('gaf-pinned-nav', config.pinnedNav);
        }

        var container = spec.container;
        if (typeof container === 'string') container = doc.querySelector(container);
        if (!container) container = doc.body;
        if (!container) return;

        var existing = spec.replace !== false ? container.querySelector('#mySidenav, .sidenav') : null;
        var nav = existing || doc.createElement('div');
        nav.className = spec.className ? ('sidenav ' + spec.className) : 'sidenav';
        nav.id = spec.id || (existing && existing.id) || 'mySidenav';
        activeNavId = nav.id;
        while (nav.firstChild) nav.removeChild(nav.firstChild);

        if (spec.closeButton !== false) {
            var closeLink = doc.createElement('a');
            closeLink.className = 'closebtn';
            closeLink.setAttribute('role', 'button');
            closeLink.textContent = '\u00d7';
            closeLink.addEventListener('pointerdown', function (ev) {
                if (typeof global.ripplet === 'function') global.ripplet(ev);
            });
            closeLink.addEventListener('click', function (ev) {
                ev.preventDefault();
                closeNav();
            });
            nav.appendChild(closeLink);
        }

        if (spec.image) {
            nav.appendChild(makeSideImage(doc, spec.image));
        }
        if (spec.title !== undefined && spec.title !== null) {
            nav.appendChild(makeSideTitle(doc, spec.title));
        }
        if ((spec.image || (spec.title !== undefined && spec.title !== null)) && spec.divider !== false) {
            nav.appendChild(doc.createElement('hr'));
            nav.appendChild(doc.createElement('br'));
        }

        var rawItems = Array.isArray(spec.items) ? spec.items : [];
        var builtLinks = [];
        var declaredActive = null;
        for (var i = 0; i < rawItems.length; i++) {
            var built = makeSideNavItem(doc, rawItems[i], Boolean(spec.closeOnClick));
            nav.appendChild(built.el);
            if (built.isAction) {
                builtLinks.push(built.el);
                if (built.el.classList.contains('gaf-side-active')) {
                    declaredActive = built.el;
                }
            }
        }

        if (!existing) {
            if (spec.prepend !== false && container.firstChild) {
                container.insertBefore(nav, container.firstChild);
            } else {
                container.appendChild(nav);
            }
        }

        controller.el = nav;
        controller.items = builtLinks;

        if (declaredActive) {
            activateSideElement(declaredActive);
        } else if (spec.active !== undefined && spec.active !== false && spec.active !== null) {
            if (typeof spec.active === 'number' && builtLinks[spec.active]) {
                activateSideElement(builtLinks[spec.active]);
            } else {
                setSideActiveItem(spec.active);
            }
        } else if (pendingSideActive !== null && pendingSideActive !== false) {
            var pending = pendingSideActive;
            pendingSideActive = null;
            setSideActiveItem(pending);
        }
    }

    /* Declare or replace the side navigation drawer from JS while keeping
       static HTML <#mySidenav> / <.sidenav> markup fully supported. */
    function sideNav(optionsOrItems) {
        var spec = normalizeSideNavSpec(optionsOrItems);
        var controller = {
            el: null,
            items: [],
            open: openNav,
            close: closeNav,
            toggle: toggleNav,
            isOpen: isNavOpen,
            setTitle: function (text) {
                if (!controller.el) {
                    spec.title = text;
                    return controller;
                }
                var titleEl = controller.el.querySelector('a.sidenav1');
                if (titleEl) titleEl.textContent = text;
                return controller;
            },
            setActiveItem: function (target) {
                return setSideActiveItem(target);
            },
            remove: function () {
                if (controller.el && controller.el.parentNode) {
                    controller.el.parentNode.removeChild(controller.el);
                }
                controller.el = null;
                controller.items = [];
            }
        };

        if (global.document && global.document.body && (typeof spec.container !== 'string' || global.document.readyState !== 'loading')) {
            mountSideNav(spec, controller);
        } else {
            pendingSideNavs.push({ spec: spec, controller: controller });
        }
        return controller;
    }

    function flushPendingSideNavs() {
        while (pendingSideNavs.length) {
            var entry = pendingSideNavs.shift();
            mountSideNav(entry.spec, entry.controller);
        }
    }

    function initExistingBottomBars() {
        var doc = global.document;
        if (!doc) return;
        if (!bottomBarBound) {
            bottomBarBound = true;
            doc.addEventListener('click', function (ev) {
                var target = ev.target;
                while (target && target !== doc && target.nodeType === 1) {
                    if (target.tagName === 'A' && target.parentNode &&
                        target.parentNode.classList && target.parentNode.classList.contains('bottom') &&
                        findBarForItem(target)) {
                        activateBottomElement(target);
                        return;
                    }
                    target = target.parentNode;
                }
            });
        }
        if (pendingBottomActive !== null) {
            if (pendingBottomActive !== false) {
                var pending = pendingBottomActive;
                pendingBottomActive = null;
                setBottomActiveItem(pending);
            }
            return;
        }
        var bars = doc.querySelectorAll('ul.bottom');
        for (var i = 0; i < bars.length; i++) {
            var items = getBarItems(bars[i]);
            if (!items.length) continue;
            var hasActive = false;
            for (var j = 0; j < items.length; j++) {
                if (items[j].classList.contains('gaf-bottom-active') ||
                    items[j].hasAttribute('data-active') ||
                    items[j].getAttribute('aria-current') === 'page') {
                    items[j].classList.add('gaf-bottom-active');
                    hasActive = true;
                    break;
                }
            }
            if (!hasActive) {
                var def = pickDefaultBottomItem(items);
                if (def) activateBottomElement(def);
            }
        }
    }

    function resolveBottomItems(target) {
        var doc = global.document;
        if (!doc || target === null || target === undefined) return [];
        if (target.nodeType === 1) return [target];
        if (typeof target === 'number') {
            var list = doc.querySelectorAll('ul.bottom li.bottom > a, ul.bottom > a');
            return list[target] ? [list[target]] : [];
        }
        if (typeof target === 'string') {
            var el = byId(target);
            if (el) return [el];
            var bar = doc.querySelector('ul.bottom');
            if (bar) {
                try {
                    var scoped = bar.querySelectorAll(target);
                    if (scoped.length) return Array.prototype.slice.call(scoped);
                } catch (e) {}
            }
            try {
                return Array.prototype.slice.call(doc.querySelectorAll(target));
            } catch (e) {
                return [];
            }
        }
        if (typeof target.length === 'number') {
            var out = [];
            for (var i = 0; i < target.length; i++) {
                out = out.concat(resolveBottomItems(target[i]));
            }
            return out;
        }
        return [];
    }

    function applyBottomItemHidden(target, hidden) {
        var items = resolveBottomItems(target);
        var hide = hidden !== false;
        for (var i = 0; i < items.length; i++) {
            items[i].classList.toggle('gaf-hidden', hide);
            if (hide) {
                items[i].setAttribute('aria-hidden', 'true');
            } else {
                items[i].removeAttribute('aria-hidden');
            }
        }
        return items.length;
    }

    /* Hide or show a bottom-bar icon item regardless of viewport mode.
       Accepts an Element, an id/CSS selector, a 0-based index, or an array. */
    function setBottomItemHidden(target, hidden) {
        var hide = hidden === undefined ? true : Boolean(hidden);
        var count = applyBottomItemHidden(target, hide);
        if (!count && global.document && global.document.readyState === 'loading') {
            pendingBottomHidden.push({ target: target, hidden: hide });
        }
        return GAF;
    }

    function hideBottomItem(target) {
        return setBottomItemHidden(target, true);
    }

    function showBottomItem(target) {
        return setBottomItemHidden(target, false);
    }

    function flushPendingBottomHidden() {
        while (pendingBottomHidden.length) {
            var entry = pendingBottomHidden.shift();
            applyBottomItemHidden(entry.target, entry.hidden);
        }
    }

    /* ---- Code Blocks (.gaf-code, gaf-code-classic="false") ----------------
     * Automatic syntax highlighting & safe Text-node escaping. Only activates
     * when gaf-code-classic="false" is declared; legacy <= 3.13 blocks remain
     * completely untouched.
     * --------------------------------------------------------------------- */
    var HTML_ESCAPE_MAP = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    };
    var JS_KEYWORDS = {
        'var': 1, 'let': 1, 'const': 1, 'function': 1, 'return': 1, 'if': 1,
        'else': 1, 'for': 1, 'while': 1, 'do': 1, 'switch': 1, 'case': 1,
        'default': 1, 'break': 1, 'continue': 1, 'try': 1, 'catch': 1,
        'finally': 1, 'throw': 1, 'new': 1, 'delete': 1, 'typeof': 1,
        'instanceof': 1, 'in': 1, 'of': 1, 'this': 1, 'class': 1, 'extends': 1,
        'super': 1, 'import': 1, 'export': 1, 'from': 1, 'async': 1, 'await': 1,
        'yield': 1, 'void': 1
    };
    var JS_LITERALS = {
        'true': 1, 'false': 1, 'null': 1, 'undefined': 1, 'NaN': 1, 'Infinity': 1
    };
    var JS_BUILTINS = {
        'GAF': 1, 'CUI': 1, 'window': 1, 'document': 1, 'console': 1, 'Math': 1,
        'Object': 1, 'Array': 1, 'JSON': 1, 'String': 1, 'Number': 1, 'Boolean': 1,
        'Promise': 1, 'Map': 1, 'Set': 1
    };

    function escapeHtml(str) {
        return String(str === undefined || str === null ? '' : str).replace(/[&<>"']/g, function (ch) {
            return HTML_ESCAPE_MAP[ch];
        });
    }

    function normalizeCodeSource(raw) {
        var text = String(raw === undefined || raw === null ? '' : raw).replace(/\r\n?/g, '\n');
        text = text.replace(/^[ \t]*\n/, '').replace(/\n[ \t]*$/, '');
        var lines = text.split('\n');
        var minIndent = null;
        for (var i = 0; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            var lead = lines[i].match(/^[ \t]*/)[0].length;
            if (minIndent === null || lead < minIndent) minIndent = lead;
        }
        if (minIndent && minIndent > 0) {
            for (var j = 0; j < lines.length; j++) {
                lines[j] = lines[j].slice(minIndent);
            }
            text = lines.join('\n');
        }
        return text;
    }

    function pushCodeToken(tokens, cls, text) {
        if (!text) return;
        var last = tokens.length ? tokens[tokens.length - 1] : null;
        if (last && last.cls === cls) {
            last.text += text;
        } else {
            tokens.push({ cls: cls, text: text });
        }
    }

    function isIdentStart(ch) {
        return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_' || ch === '$';
    }

    function isIdentPart(ch) {
        return isIdentStart(ch) || (ch >= '0' && ch <= '9');
    }

    function isDigit(ch) {
        return ch >= '0' && ch <= '9';
    }

    function isHexDigit(ch) {
        return isDigit(ch) || (ch >= 'a' && ch <= 'f') || (ch >= 'A' && ch <= 'F');
    }

    function scanQuotedString(code, start, allowNewline) {
        var quote = code[start];
        var i = start + 1;
        while (i < code.length) {
            var ch = code[i];
            if (ch === '\\') {
                i += (i + 1 < code.length) ? 2 : 1;
                continue;
            }
            if (ch === quote) {
                return i + 1;
            }
            if (!allowNewline && ch === '\n') {
                return i;
            }
            i += 1;
        }
        return i;
    }

    function tokenizeJs(code, out) {
        var tokens = out || [];
        var i = 0;
        var len = code.length;
        var canRegex = true;

        while (i < len) {
            var ch = code[i];
            var next = i + 1 < len ? code[i + 1] : '';

            if (ch === '/' && next === '/') {
                var lineEnd = code.indexOf('\n', i + 2);
                var endLine = lineEnd === -1 ? len : lineEnd;
                pushCodeToken(tokens, 'trip gaf-code-comment', code.slice(i, endLine));
                i = endLine;
                continue;
            }

            if (ch === '/' && next === '*') {
                var closeIdx = code.indexOf('*/', i + 2);
                var endBlock = closeIdx === -1 ? len : closeIdx + 2;
                pushCodeToken(tokens, 'trip gaf-code-comment', code.slice(i, endBlock));
                i = endBlock;
                continue;
            }

            if (ch === '\'' || ch === '"' || ch === '`') {
                var strEnd = scanQuotedString(code, i, ch === '`');
                pushCodeToken(tokens, 'gaf-code-str', code.slice(i, strEnd));
                i = strEnd;
                canRegex = false;
                continue;
            }

            if (ch === '/' && canRegex) {
                var j = i + 1;
                var inClass = false;
                var closed = false;
                while (j < len && code[j] !== '\n') {
                    if (code[j] === '\\') {
                        j += (j + 1 < len) ? 2 : 1;
                        continue;
                    }
                    if (code[j] === '[') {
                        inClass = true;
                    } else if (code[j] === ']' && inClass) {
                        inClass = false;
                    } else if (code[j] === '/' && !inClass) {
                        j += 1;
                        closed = true;
                        break;
                    }
                    j += 1;
                }
                if (closed) {
                    while (j < len && ((code[j] >= 'a' && code[j] <= 'z') || (code[j] >= 'A' && code[j] <= 'Z'))) {
                        j += 1;
                    }
                    pushCodeToken(tokens, 'gaf-code-str', code.slice(i, j));
                    i = j;
                    canRegex = false;
                    continue;
                }
            }

            if (isDigit(ch) || (ch === '.' && isDigit(next))) {
                var n = i;
                if (code[n] === '0' && (code[n + 1] === 'x' || code[n + 1] === 'X')) {
                    n += 2;
                    while (n < len && isHexDigit(code[n])) n += 1;
                } else {
                    while (n < len && (isDigit(code[n]) || code[n] === '.')) n += 1;
                }
                pushCodeToken(tokens, 'gaf-code-num', code.slice(i, n));
                i = n;
                canRegex = false;
                continue;
            }

            if (isIdentStart(ch)) {
                var k = i + 1;
                while (k < len && isIdentPart(code[k])) k += 1;
                var word = code.slice(i, k);
                var la = k;
                while (la < len && (code[la] === ' ' || code[la] === '\t')) la += 1;
                if (JS_LITERALS[word]) {
                    pushCodeToken(tokens, 'gaf-code-num', word);
                    canRegex = false;
                } else if (JS_KEYWORDS[word]) {
                    pushCodeToken(tokens, 'nickname gaf-code-key', word);
                    canRegex = true;
                } else if (JS_BUILTINS[word]) {
                    pushCodeToken(tokens, 'nickname gaf-code-key', word);
                    canRegex = false;
                } else if (code[la] === '(') {
                    pushCodeToken(tokens, 'gaf-code-fn', word);
                    canRegex = false;
                } else {
                    pushCodeToken(tokens, '', word);
                    canRegex = false;
                }
                i = k;
                continue;
            }

            pushCodeToken(tokens, '', ch);
            if (ch !== ' ' && ch !== '\t' && ch !== '\n') {
                canRegex = '=(,[{:;!&|?+-*/%~^'.indexOf(ch) !== -1;
            }
            i += 1;
        }
        return tokens;
    }

    function tokenizeCss(code, out) {
        var tokens = out || [];
        var i = 0;
        var len = code.length;
        var braceDepth = 0;
        var inPropValue = false;

        while (i < len) {
            var ch = code[i];
            var next = i + 1 < len ? code[i + 1] : '';

            if (ch === '/' && next === '*') {
                var closeIdx = code.indexOf('*/', i + 2);
                var endBlock = closeIdx === -1 ? len : closeIdx + 2;
                pushCodeToken(tokens, 'trip gaf-code-comment', code.slice(i, endBlock));
                i = endBlock;
                continue;
            }

            if (ch === '\'' || ch === '"') {
                var strEnd = scanQuotedString(code, i, false);
                pushCodeToken(tokens, 'gaf-code-str', code.slice(i, strEnd));
                i = strEnd;
                continue;
            }

            if (ch === '@') {
                var a = i + 1;
                while (a < len && (isIdentPart(code[a]) || code[a] === '-')) a += 1;
                pushCodeToken(tokens, 'nickname gaf-code-key', code.slice(i, a));
                i = a;
                continue;
            }

            if (ch === '{') {
                braceDepth += 1;
                inPropValue = false;
                pushCodeToken(tokens, '', ch);
                i += 1;
                continue;
            }
            if (ch === '}') {
                braceDepth = Math.max(0, braceDepth - 1);
                inPropValue = false;
                pushCodeToken(tokens, '', ch);
                i += 1;
                continue;
            }
            if (ch === ':' && braceDepth > 0) {
                inPropValue = true;
                pushCodeToken(tokens, '', ch);
                i += 1;
                continue;
            }
            if (ch === ';' && braceDepth > 0) {
                inPropValue = false;
                pushCodeToken(tokens, '', ch);
                i += 1;
                continue;
            }

            if (ch === '#' && isHexDigit(next) && braceDepth > 0 && inPropValue) {
                var h = i + 1;
                while (h < len && isHexDigit(code[h])) h += 1;
                pushCodeToken(tokens, 'gaf-code-num', code.slice(i, h));
                i = h;
                continue;
            }

            if (braceDepth > 0 && inPropValue && (isDigit(ch) || (ch === '-' && isDigit(next)) || (ch === '.' && isDigit(next)))) {
                var u = i + (ch === '-' ? 1 : 0);
                while (u < len && (isDigit(code[u]) || code[u] === '.')) u += 1;
                while (u < len && ((code[u] >= 'a' && code[u] <= 'z') || code[u] === '%')) u += 1;
                pushCodeToken(tokens, 'gaf-code-num', code.slice(i, u));
                i = u;
                continue;
            }

            if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '-') {
                var p = i + 1;
                while (p < len && (isIdentPart(code[p]) || code[p] === '-')) p += 1;
                var word = code.slice(i, p);
                if (braceDepth > 0 && !inPropValue) {
                    pushCodeToken(tokens, 'gaf-code-attr', word);
                } else if (braceDepth === 0) {
                    pushCodeToken(tokens, 'nickname gaf-code-key', word);
                } else {
                    pushCodeToken(tokens, '', word);
                }
                i = p;
                continue;
            }

            pushCodeToken(tokens, '', ch);
            i += 1;
        }
        return tokens;
    }

    function tokenizeHtml(code, out) {
        var tokens = out || [];
        var i = 0;
        var len = code.length;
        var lower = code.toLowerCase();

        while (i < len) {
            if (code[i] === '<') {
                if (code.slice(i, i + 4) === '<!--') {
                    var cEnd = code.indexOf('-->', i + 4);
                    var commentEnd = cEnd === -1 ? len : cEnd + 3;
                    pushCodeToken(tokens, 'trip gaf-code-comment', code.slice(i, commentEnd));
                    i = commentEnd;
                    continue;
                }

                if (code[i + 1] === '!') {
                    var d = i + 2;
                    while (d < len && code[d] !== '>') {
                        if (code[d] === '"' || code[d] === '\'') {
                            d = scanQuotedString(code, d, true);
                        } else {
                            d += 1;
                        }
                    }
                    if (d < len && code[d] === '>') d += 1;
                    pushCodeToken(tokens, 'nickname gaf-code-key', code.slice(i, d));
                    i = d;
                    continue;
                }

                var isClosing = code[i + 1] === '/';
                var nameStart = i + (isClosing ? 2 : 1);
                if (nameStart < len && ((code[nameStart] >= 'a' && code[nameStart] <= 'z') || (code[nameStart] >= 'A' && code[nameStart] <= 'Z'))) {
                    var nEnd = nameStart + 1;
                    while (nEnd < len && (isIdentPart(code[nEnd]) || code[nEnd] === ':' || code[nEnd] === '-')) {
                        nEnd += 1;
                    }
                    var tagName = lower.slice(nameStart, nEnd);
                    pushCodeToken(tokens, 'nickname gaf-code-key', code.slice(i, nEnd));
                    i = nEnd;

                    var hasSrc = false;
                    var selfClosing = false;
                    while (i < len && code[i] !== '>') {
                        if (code[i] === '/' && code[i + 1] === '>') {
                            selfClosing = true;
                            pushCodeToken(tokens, 'nickname gaf-code-key', '/>');
                            i += 2;
                            break;
                        }
                        if (code[i] === '"' || code[i] === '\'') {
                            var valEnd = scanQuotedString(code, i, true);
                            pushCodeToken(tokens, 'gaf-code-str', code.slice(i, valEnd));
                            i = valEnd;
                            continue;
                        }
                        if (isIdentStart(code[i]) || code[i] === ':') {
                            var aEnd = i + 1;
                            while (aEnd < len && (isIdentPart(code[aEnd]) || code[aEnd] === ':' || code[aEnd] === '-' || code[aEnd] === '.')) {
                                aEnd += 1;
                            }
                            var attr = code.slice(i, aEnd);
                            if (attr.toLowerCase() === 'src') hasSrc = true;
                            pushCodeToken(tokens, 'gaf-code-attr', attr);
                            i = aEnd;
                            continue;
                        }
                        pushCodeToken(tokens, '', code[i]);
                        i += 1;
                    }
                    if (!selfClosing && i < len && code[i] === '>') {
                        pushCodeToken(tokens, 'nickname gaf-code-key', '>');
                        i += 1;
                    }

                    if (!isClosing && !selfClosing && ((tagName === 'script' && !hasSrc) || tagName === 'style')) {
                        var closeTagIdx = lower.indexOf('</' + tagName, i);
                        var bodyEnd = closeTagIdx === -1 ? len : closeTagIdx;
                        var innerBody = code.slice(i, bodyEnd);
                        if (innerBody) {
                            if (tagName === 'script') tokenizeJs(innerBody, tokens);
                            else tokenizeCss(innerBody, tokens);
                        }
                        i = bodyEnd;
                    }
                    continue;
                }
            }

            var nextLt = code.indexOf('<', i + 1);
            var textEnd = nextLt === -1 ? len : nextLt;
            pushCodeToken(tokens, '', code.slice(i, textEnd));
            i = textEnd;
        }
        return tokens;
    }

    function detectCodeLang(code, hint) {
        if (hint) {
            var h = String(hint).trim().toLowerCase();
            if (h === 'html' || h === 'xml' || h === 'svg') return 'html';
            if (h === 'css' || h === 'scss') return 'css';
            if (h === 'js' || h === 'javascript' || h === 'json') return 'js';
            if (h === 'plain' || h === 'text' || h === 'none') return 'plain';
        }
        var trimmed = code.trim();
        if (!trimmed) return 'plain';
        if (/^(?:<!--|<!doctype\b|<\/?[a-zA-Z][\w:-]*(?:\s|>|\/))/.test(trimmed)) return 'html';
        if (/@(?:media|layer|keyframes|supports|font-face|import)\b/.test(trimmed)) return 'css';
        if (!/\b(?:var|let|const|function|return|window|document)\b/.test(trimmed) &&
            /^[.#a-zA-Z:][^{\n]*\{[^}]*:[ \t]*[^;\n]+;/.test(trimmed)) {
            return 'css';
        }
        if (/<\/?[a-zA-Z][\w:-]*(?:\s+[\w:-]+=|\s*\/?>)/.test(trimmed) &&
            !/\b(?:var|let|const|function|return)\b/.test(trimmed)) {
            return 'html';
        }
        return 'js';
    }

    function tokenizeCode(code, lang) {
        if (lang === 'plain') return [{ cls: '', text: code }];
        if (lang === 'html') return tokenizeHtml(code);
        if (lang === 'css') return tokenizeCss(code);
        return tokenizeJs(code);
    }

    function isRenderedCodeNode(el) {
        if (!el || !el.children || !renderedCodeSpans) return false;
        for (var i = 0; i < el.children.length; i++) {
            if (!renderedCodeSpans.has(el.children[i])) return false;
        }
        return el._gafCodeRendered === true;
    }

    function renderCodeTokens(doc, container, tokens) {
        var frag = doc.createDocumentFragment ? doc.createDocumentFragment() : null;
        var dest = frag || container;
        container.textContent = '';
        for (var i = 0; i < tokens.length; i++) {
            var tok = tokens[i];
            if (!tok.cls) {
                dest.appendChild(doc.createTextNode(tok.text));
            } else {
                var span = doc.createElement('span');
                span.className = tok.cls;
                span.textContent = tok.text;
                if (renderedCodeSpans) renderedCodeSpans.add(span);
                dest.appendChild(span);
            }
        }
        if (frag) container.appendChild(frag);
    }

    function resolveCodeTarget(el) {
        if (!el || el.nodeType !== 1) return el;
        if (el.tagName === 'DIV') {
            var child = el.querySelector ? el.querySelector('pre, code') : null;
            if (child) return child;
        }
        return el;
    }

    function highlightCodeElement(el, options) {
        var doc = global.document;
        if (!doc || !el || el.nodeType !== 1) return null;

        if (typeof options === 'string') {
            options = { code: options };
        }
        options = options || {};

        if (!options.force && el.getAttribute('gaf-code-classic') !== 'false') {
            return el;
        }

        if (el.tagName === 'TEXTAREA' || (el.tagName === 'SCRIPT' && el.getAttribute('type') === 'text/plain')) {
            var pre = doc.createElement('pre');
            pre.className = el.className ? el.className : 'gaf-code';
            if (!pre.classList.contains('gaf-code')) pre.classList.add('gaf-code');
            if (el.id) pre.id = el.id;
            pre.setAttribute('gaf-code-classic', 'false');
            var langAttr = el.getAttribute('data-lang');
            if (langAttr) pre.setAttribute('data-lang', langAttr);
            var rawInput = options.code !== undefined ? options.code : (el.tagName === 'TEXTAREA' ? el.value : el.textContent);
            if (el.parentNode) el.parentNode.replaceChild(pre, el);
            el = pre;
            options = { code: rawInput, lang: options.lang || langAttr, force: true };
        }

        var target = resolveCodeTarget(el);
        if (!target.classList.contains('gaf-code') &&
            !(el.classList && el.classList.contains('gaf-code'))) {
            target.classList.add('gaf-code');
        }

        var rawCode = options.code !== undefined ? options.code : target.textContent;
        var source = normalizeCodeSource(rawCode);
        var lang = detectCodeLang(source, options.lang || target.getAttribute('data-lang') || el.getAttribute('data-lang'));

        if (target._gafCodeSource === source && target._gafCodeLang === lang && isRenderedCodeNode(target)) {
            return target;
        }

        var tokens = tokenizeCode(source, lang);
        renderCodeTokens(doc, target, tokens);
        target._gafCodeSource = source;
        target._gafCodeLang = lang;
        target._gafCodeRendered = true;
        if (codeObserver && typeof codeObserver.takeRecords === 'function') {
            codeObserver.takeRecords();
        }
        return target;
    }

    /* Highlight a specific code element (when passed) or all modern blocks
       marked with gaf-code-classic="false". Legacy blocks are never modified. */
    function highlightCode(target, options) {
        var doc = global.document;
        if (!doc) return GAF;
        if (!target) {
            var list = doc.querySelectorAll('[gaf-code-classic="false"]');
            for (var i = 0; i < list.length; i++) {
                highlightCodeElement(list[i], options);
            }
            return GAF;
        }
        var el = typeof target === 'string' ? (byId(target) || doc.querySelector(target)) : target;
        if (el) highlightCodeElement(el, options);
        return GAF;
    }

    function observeCodeBlocks() {
        var doc = global.document;
        if (codeObserverBound || !doc || !doc.body || typeof global.MutationObserver !== 'function') return;
        codeObserverBound = true;
        codeObserver = new global.MutationObserver(function (mutations) {
            for (var m = 0; m < mutations.length; m++) {
                var rec = mutations[m];
                if (rec.type === 'attributes') {
                    if (rec.target && rec.target.getAttribute && rec.target.getAttribute('gaf-code-classic') === 'false') {
                        highlightCodeElement(rec.target);
                    }
                } else if (rec.type === 'childList') {
                    var tgt = rec.target;
                    while (tgt && tgt !== doc && tgt.nodeType === 1) {
                        if (tgt.getAttribute && tgt.getAttribute('gaf-code-classic') === 'false') {
                            highlightCodeElement(tgt);
                            break;
                        }
                        tgt = tgt.parentNode;
                    }
                    for (var a = 0; a < rec.addedNodes.length; a++) {
                        var added = rec.addedNodes[a];
                        if (!added || added.nodeType !== 1) continue;
                        if (added.getAttribute && added.getAttribute('gaf-code-classic') === 'false') {
                            highlightCodeElement(added);
                        }
                        if (added.querySelectorAll) {
                            var nested = added.querySelectorAll('[gaf-code-classic="false"]');
                            for (var n = 0; n < nested.length; n++) {
                                highlightCodeElement(nested[n]);
                            }
                        }
                    }
                }
            }
        });
        codeObserver.observe(doc.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['gaf-code-classic', 'data-lang']
        });
    }

    var TOKEN_TYPE_CLASS = {
        comment: 'trip gaf-code-comment',
        trip: 'trip gaf-code-comment',
        key: 'nickname gaf-code-key',
        keyword: 'nickname gaf-code-key',
        nickname: 'nickname gaf-code-key',
        str: 'gaf-code-str',
        string: 'gaf-code-str',
        num: 'gaf-code-num',
        number: 'gaf-code-num',
        attr: 'gaf-code-attr',
        fn: 'gaf-code-fn',
        val: 'text gaf-code-val',
        text: 'text gaf-code-val'
    };

    function normalizeCodeBlockSpec(optionsOrCode) {
        if (typeof optionsOrCode === 'string') {
            return { code: optionsOrCode };
        }
        if (Array.isArray(optionsOrCode)) {
            return { code: optionsOrCode.join('\n') };
        }
        var spec = optionsOrCode || {};
        if (Array.isArray(spec.lines) && spec.code === undefined) {
            spec = Object.assign({}, spec, { code: spec.lines.join('\n') });
        }
        return spec;
    }

    function applyExplicitTokens(doc, container, rawTokens) {
        var tokens = [];
        for (var i = 0; i < rawTokens.length; i++) {
            var item = rawTokens[i];
            if (typeof item === 'string') {
                pushCodeToken(tokens, '', item);
            } else if (Array.isArray(item)) {
                pushCodeToken(tokens, TOKEN_TYPE_CLASS[item[0]] || item[0] || '', String(item[1] || ''));
            } else if (item) {
                var cls = item.className || TOKEN_TYPE_CLASS[item.type] || '';
                pushCodeToken(tokens, cls, String(item.text !== undefined ? item.text : (item.value || '')));
            }
        }
        renderCodeTokens(doc, container, tokens);
        container._gafCodeSource = container.textContent;
        container._gafCodeRendered = true;
    }

    function mountCodeBlock(spec, controller) {
        var doc = global.document;
        if (!doc) return;

        var targetEl = spec.target || spec.replace;
        if (typeof targetEl === 'string') targetEl = doc.querySelector(targetEl);

        var root;
        var pre;
        if (targetEl && targetEl.nodeType === 1) {
            if (spec.wrap) {
                root = targetEl.tagName === 'DIV' ? targetEl : doc.createElement('div');
                root.className = spec.wrapClassName ? ('chatinfo ' + spec.wrapClassName) : 'chatinfo';
                if (spec.id) root.id = spec.id;
                while (root.firstChild) root.removeChild(root.firstChild);
                pre = doc.createElement('pre');
                root.appendChild(pre);
                if (root !== targetEl && targetEl.parentNode) {
                    targetEl.parentNode.replaceChild(root, targetEl);
                }
            } else if (targetEl.tagName === 'PRE' || targetEl.tagName === 'CODE') {
                pre = targetEl;
                root = pre;
            } else {
                pre = doc.createElement('pre');
                root = pre;
                if (targetEl.parentNode) targetEl.parentNode.replaceChild(pre, targetEl);
            }
        } else {
            pre = doc.createElement('pre');
            root = pre;
            if (spec.wrap) {
                var wrap = doc.createElement('div');
                wrap.className = spec.wrapClassName ? ('chatinfo ' + spec.wrapClassName) : 'chatinfo';
                if (spec.id) wrap.id = spec.id;
                wrap.appendChild(pre);
                root = wrap;
            }
        }

        pre.className = spec.className ? ('gaf-code ' + spec.className) : 'gaf-code';
        if (spec.id && !spec.wrap) pre.id = spec.id;
        if (spec.classic) {
            pre.setAttribute('gaf-code-classic', 'true');
        } else {
            pre.setAttribute('gaf-code-classic', 'false');
        }
        if (spec.lang) {
            pre.setAttribute('data-lang', spec.lang);
        }

        if (spec.ripple && !root._gafCodeRippleBound) {
            root._gafCodeRippleBound = true;
            root.addEventListener('pointerdown', function (ev) {
                if (typeof global.ripplet === 'function') global.ripplet(ev);
            });
        }

        if (!targetEl) {
            appendNodeToContainer(doc, root, spec);
        }

        controller.el = root;
        controller.codeEl = pre;

        if (Array.isArray(spec.tokens)) {
            applyExplicitTokens(doc, pre, spec.tokens);
        } else {
            var raw = spec.code !== undefined ? spec.code : (spec.text !== undefined ? spec.text : '');
            if (spec.classic) {
                pre.textContent = normalizeCodeSource(raw);
                pre._gafCodeSource = pre.textContent;
                pre._gafCodeRendered = false;
            } else {
                highlightCodeElement(pre, { code: raw, lang: spec.lang, force: true });
            }
        }
    }

    function codeBlock(optionsOrCode) {
        var spec = normalizeCodeBlockSpec(optionsOrCode);
        var doc = global.document;
        if (!doc) return null;

        var controller = {
            el: null,
            codeEl: null,
            setCode: function (nextCode, lang) {
                var nextRaw = Array.isArray(nextCode) ? nextCode.join('\n') : nextCode;
                if (!controller.codeEl) {
                    spec.code = nextRaw;
                    if (lang !== undefined) spec.lang = lang;
                    return controller;
                }
                if (lang !== undefined) {
                    controller.codeEl.setAttribute('data-lang', lang);
                }
                if (spec.classic) {
                    controller.codeEl.textContent = normalizeCodeSource(nextRaw);
                    controller.codeEl._gafCodeSource = controller.codeEl.textContent;
                } else {
                    highlightCodeElement(controller.codeEl, {
                        code: nextRaw,
                        lang: lang || spec.lang,
                        force: true
                    });
                }
                return controller;
            },
            getCode: function () {
                if (!controller.codeEl) {
                    return spec.code !== undefined ? String(spec.code) : (spec.text || '');
                }
                return controller.codeEl.textContent;
            },
            setLang: function (lang) {
                spec.lang = lang;
                if (!controller.codeEl) return controller;
                if (lang) controller.codeEl.setAttribute('data-lang', lang);
                else controller.codeEl.removeAttribute('data-lang');
                if (!spec.classic) {
                    highlightCodeElement(controller.codeEl, {
                        code: controller.codeEl.textContent,
                        lang: lang,
                        force: true
                    });
                }
                return controller;
            },
            remove: function () {
                if (controller.el && controller.el.parentNode) {
                    controller.el.parentNode.removeChild(controller.el);
                }
                controller.el = null;
                controller.codeEl = null;
            }
        };

        if (needsDomReadyForSpec(doc, spec)) {
            pendingCodeBlocks.push({ spec: spec, controller: controller });
        } else {
            mountCodeBlock(spec, controller);
        }
        return controller;
    }

    function needsDomReadyForSpec(doc, spec) {
        if (spec.mount === false || spec.container === false) return false;
        if (!doc.body) return true;
        return doc.readyState === 'loading' &&
            (typeof spec.container === 'string' || typeof (spec.target || spec.replace) === 'string');
    }

    function appendNodeToContainer(doc, node, spec) {
        if (spec.mount === false || spec.container === false) return;
        var parent = spec.container;
        if (typeof parent === 'string') parent = doc.querySelector(parent);
        if (!parent) parent = doc.body;
        if (!parent) return;
        if (spec.prepend && parent.firstChild) {
            parent.insertBefore(node, parent.firstChild);
        } else {
            parent.appendChild(node);
        }
    }

    function flushPendingCodeBlocks() {
        while (pendingCodeBlocks.length) {
            var entry = pendingCodeBlocks.shift();
            mountCodeBlock(entry.spec, entry.controller);
        }
    }

    /* ---- Inputs (.gaf-field / .gafinput / input.gaf) ---------------------- */
    function normalizeInputSpec(optionsOrLabel) {
        if (typeof optionsOrLabel === 'string') {
            return { label: optionsOrLabel };
        }
        return optionsOrLabel || {};
    }

    function createInputLabel(doc, inputId, text, spec) {
        var labelEl = doc.createElement('label');
        labelEl.className = spec.labelClassName ? ('gafinput ' + spec.labelClassName) : 'gafinput';
        if (spec.labelId) labelEl.id = spec.labelId;
        labelEl.setAttribute('for', inputId);
        labelEl.textContent = text;
        return labelEl;
    }

    function mountInput(spec, controller) {
        var doc = global.document;
        if (!doc) return;

        var targetEl = spec.target || spec.replace;
        if (typeof targetEl === 'string') targetEl = doc.querySelector(targetEl);

        var field;
        if (targetEl && targetEl.nodeType === 1) {
            if (targetEl.tagName === 'DIV') {
                field = targetEl;
                while (field.firstChild) field.removeChild(field.firstChild);
            } else {
                field = doc.createElement('div');
                if (targetEl.parentNode) targetEl.parentNode.replaceChild(field, targetEl);
            }
        } else {
            field = doc.createElement('div');
        }

        var extraFieldCls = spec.fieldClassName || spec.wrapperClassName;
        field.className = extraFieldCls ? ('gaf-field ' + extraFieldCls) : 'gaf-field';
        if (spec.fieldId) field.id = spec.fieldId;

        var inputId = spec.id || ('gaf-input-' + (++inputSeq));
        var inputEl = doc.createElement('input');
        inputEl.id = inputId;
        inputEl.className = spec.className ? ('gaf ' + spec.className) : 'gaf';
        inputEl.type = spec.type || 'text';
        if (spec.name) inputEl.name = spec.name;
        if (spec.placeholder !== undefined && spec.placeholder !== null) {
            inputEl.placeholder = String(spec.placeholder);
        }
        if (spec.value !== undefined && spec.value !== null) {
            inputEl.value = String(spec.value);
        }
        if (spec.disabled) inputEl.disabled = true;
        if (spec.readOnly || spec.readonly) inputEl.readOnly = true;
        if (spec.required) inputEl.required = true;
        if (spec.maxLength !== undefined) inputEl.maxLength = spec.maxLength;
        if (spec.autocomplete !== undefined) inputEl.autocomplete = spec.autocomplete;
        if (spec.ariaLabel) inputEl.setAttribute('aria-label', spec.ariaLabel);

        var labelEl = null;
        if (spec.label !== false && (spec.label !== undefined || spec.title !== undefined)) {
            var labelText = spec.label !== undefined ? String(spec.label) : String(spec.title);
            labelEl = createInputLabel(doc, inputId, labelText, spec);
            field.appendChild(labelEl);
        }
        field.appendChild(inputEl);

        if (typeof spec.onInput === 'function') {
            inputEl.addEventListener('input', function (ev) {
                spec.onInput.call(inputEl, inputEl.value, ev);
            });
        }
        if (typeof spec.onChange === 'function') {
            inputEl.addEventListener('change', function (ev) {
                spec.onChange.call(inputEl, inputEl.value, ev);
            });
        }
        if (typeof spec.onFocus === 'function') {
            inputEl.addEventListener('focus', function (ev) {
                spec.onFocus.call(inputEl, ev);
            });
        }
        if (typeof spec.onBlur === 'function') {
            inputEl.addEventListener('blur', function (ev) {
                spec.onBlur.call(inputEl, ev);
            });
        }
        if (typeof spec.onKeyDown === 'function' || typeof spec.onEnter === 'function') {
            inputEl.addEventListener('keydown', function (ev) {
                if (typeof spec.onKeyDown === 'function') {
                    spec.onKeyDown.call(inputEl, ev);
                }
                if ((ev.key === 'Enter' || ev.keyCode === 13) && typeof spec.onEnter === 'function') {
                    spec.onEnter.call(inputEl, inputEl.value, ev);
                }
            });
        }

        if (!targetEl) {
            appendNodeToContainer(doc, field, spec);
        }

        controller.el = field;
        controller.fieldEl = field;
        controller.labelEl = labelEl;
        controller.inputEl = inputEl;
    }

    function gafInput(optionsOrLabel) {
        var spec = normalizeInputSpec(optionsOrLabel);
        var doc = global.document;
        if (!doc) return null;

        var controller = {
            el: null,
            fieldEl: null,
            labelEl: null,
            inputEl: null,
            getValue: function () {
                if (!controller.inputEl) {
                    return spec.value !== undefined && spec.value !== null ? String(spec.value) : '';
                }
                return controller.inputEl.value;
            },
            setValue: function (val) {
                var str = val === undefined || val === null ? '' : String(val);
                if (!controller.inputEl) {
                    spec.value = str;
                    return controller;
                }
                controller.inputEl.value = str;
                return controller;
            },
            setLabel: function (text) {
                var str = text === undefined || text === null ? '' : String(text);
                if (!controller.inputEl) {
                    spec.label = str;
                    return controller;
                }
                if (!controller.labelEl) {
                    controller.labelEl = createInputLabel(doc, controller.inputEl.id, str, spec);
                    controller.fieldEl.insertBefore(controller.labelEl, controller.inputEl);
                } else {
                    controller.labelEl.textContent = str;
                }
                return controller;
            },
            setPlaceholder: function (text) {
                var str = text === undefined || text === null ? '' : String(text);
                if (!controller.inputEl) {
                    spec.placeholder = str;
                    return controller;
                }
                controller.inputEl.placeholder = str;
                return controller;
            },
            setDisabled: function (disabled) {
                var flag = Boolean(disabled);
                if (!controller.inputEl) {
                    spec.disabled = flag;
                    return controller;
                }
                controller.inputEl.disabled = flag;
                return controller;
            },
            focus: function () {
                if (controller.inputEl && typeof controller.inputEl.focus === 'function') {
                    controller.inputEl.focus();
                }
                return controller;
            },
            remove: function () {
                if (controller.el && controller.el.parentNode) {
                    controller.el.parentNode.removeChild(controller.el);
                }
                controller.el = null;
                controller.fieldEl = null;
                controller.labelEl = null;
                controller.inputEl = null;
            }
        };

        if (needsDomReadyForSpec(doc, spec)) {
            pendingInputs.push({ spec: spec, controller: controller });
        } else {
            mountInput(spec, controller);
        }
        return controller;
    }

    function flushPendingInputs() {
        while (pendingInputs.length) {
            var entry = pendingInputs.shift();
            mountInput(entry.spec, entry.controller);
        }
    }

    function aHref(url) {
        global.location.href = url;
    }

    function refresh() {
        global.location.reload();
    }

    function adjustIframe() {
        var ifm = byId('bi_iframe');
        if (!ifm) return;
        ifm.height = global.document.documentElement.clientHeight;
        ifm.width = global.document.documentElement.clientWidth;
    }

    function sleep(milliSeconds) {
        var startTime = new Date().getTime();
        while (new Date().getTime() < startTime + milliSeconds) {}
    }

    if (global.document.readyState === 'loading') {
        global.document.addEventListener('DOMContentLoaded', function () {
            bindVisibility();
            bindStickyTopbar();
            bindBackdropAndJquery();
            observeAlerts();
            flushPendingBackdrops();
            flushPendingSideNavs();
            flushPendingTopBars();
            flushPendingBottomBars();
            flushPendingBottomHidden();
            initExistingBottomBars();
            flushPendingCodeBlocks();
            flushPendingInputs();
            highlightCode();
            observeCodeBlocks();
        });
    } else {
        bindVisibility();
        bindStickyTopbar();
        bindBackdropAndJquery();
        observeAlerts();
        flushPendingBackdrops();
        flushPendingSideNavs();
        flushPendingTopBars();
        flushPendingBottomBars();
        flushPendingBottomHidden();
        initExistingBottomBars();
        flushPendingCodeBlocks();
        flushPendingInputs();
        highlightCode();
        observeCodeBlocks();
    }

    var GAF = {
        version: VERSION,
        init: init,
        openNav: openNav,
        closeNav: closeNav,
        toggleNav: toggleNav,
        isNavOpen: isNavOpen,
        sideNav: sideNav,
        setSideActiveItem: setSideActiveItem,
        backdrop: backdrop,
        closeAllBackdrops: closeAllBackdrops,
        topBar: topBar,
        bottomBar: bottomBar,
        setBottomActiveItem: setBottomActiveItem,
        setBottomItemHidden: setBottomItemHidden,
        hideBottomItem: hideBottomItem,
        showBottomItem: showBottomItem,
        escapeHtml: escapeHtml,
        highlightCode: highlightCode,
        codeBlock: codeBlock,
        input: gafInput,
        gafInput: gafInput,
        alert: alert,
        alertOpen: alertOpen,
        alertClose: alertClose,
        alertSideClose: alertSideClose,
        backdropClick: backdropClick,
        fadeIn: fadeIn,
        fadeOut: fadeOut,
        aHref: aHref,
        refresh: refresh,
        adjustIframe: adjustIframe,
        sleep: sleep
    };

    global.GAF = GAF;
    global.gaf = GAF;
    global.gafVersion = 'GS App Frame by zzChumo,Version ' + VERSION;
    global.openNav = openNav;
    global.closeNav = closeNav;
    global.toggleNav = toggleNav;
    global.isNavOpen = isNavOpen;
    global.alert = alert;
    global.alertOpen = alertOpen;
    global.alertClose = alertClose;
    global.alertSideClose = alertSideClose;
    global.backdropClick = backdropClick;
    global.fadeIn = fadeIn;
    global.fadeOut = fadeOut;
    global.aHref = aHref;
    global.refresh = refresh;
    global.adjustIframe = adjustIframe;
    global.sleep = sleep;
})(window);
