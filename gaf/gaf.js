/* ==========================================================================
   GS App Frame (GAF) V3.13 — Core Script
   WTFPL v2
   ========================================================================== */
(function (global) {
    'use strict';

    var VERSION = '3.13';
    var fadeTimers = {};
    var navDrawerOpen = false;
    var currentAlert = null;
    var alertSeq = 0;
    var backdropSeq = 0;
    var openBackdrops = [];
    var pendingBackdrops = [];
    var activeAlertEntries = [];
    var navBackdrop = null;
    var alertObserverBound = false;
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
