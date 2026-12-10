/* ==========================================================================
   GS App Frame (GAF) V3.12 — Core Script
   WTFPL v2
   ========================================================================== */
(function (global) {
    'use strict';

    var VERSION = '3.12';
    var fadeTimers = {};
    var navDrawerOpen = false;
    var currentAlert = null;
    var alertSeq = 0;
    var normalTitle = global.document ? global.document.title : '';
    var config = {
        pinnedNav: false,
        stickyTopbar: false,
        visibilityTitle: '应用摸鱼中...'
    };
    var visibilityBound = false;
    var scrollBound = false;

    function byId(id) {
        return global.document.getElementById(id);
    }

    function isDarkScheme() {
        return global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    function fadeIn(element, speed) {
        var el = typeof element === 'string' ? byId(element) : element;
        if (!el) return;
        var key = el.id || element;
        if (fadeTimers[key]) {
            clearInterval(fadeTimers[key]);
            delete fadeTimers[key];
        }
        if (el.style.opacity != 1) {
            var stepMs = speed || 30;
            var num = parseFloat(el.style.opacity || 0) * 10;
            fadeTimers[key] = setInterval(function () {
                num++;
                el.style.opacity = num / 10;
                if (num >= 10) {
                    clearInterval(fadeTimers[key]);
                    delete fadeTimers[key];
                }
            }, stepMs);
        }
    }

    function fadeOut(element, speed, onDone) {
        var el = typeof element === 'string' ? byId(element) : element;
        if (!el) {
            if (onDone) onDone();
            return;
        }
        var key = el.id || element;
        if (fadeTimers[key]) {
            clearInterval(fadeTimers[key]);
            delete fadeTimers[key];
        }
        if (el.style.opacity != 0) {
            var stepMs = speed || 30;
            var num = (el.style.opacity === '' ? 1 : parseFloat(el.style.opacity)) * 10;
            fadeTimers[key] = setInterval(function () {
                num--;
                if (num <= 0) {
                    el.style.opacity = 0;
                    clearInterval(fadeTimers[key]);
                    delete fadeTimers[key];
                    if (onDone) onDone();
                } else {
                    el.style.opacity = num / 10;
                }
            }, stepMs);
        } else if (onDone) {
            onDone();
        }
    }

    function isNavOpen() {
        var nav = byId('mySidenav');
        if (!nav) return false;
        if (config.pinnedNav && global.document.documentElement.clientWidth > 800) {
            return false;
        }
        return navDrawerOpen || nav.style.left === '0px' || nav.style.left === '0';
    }

    function openNav() {
        var nav = byId('mySidenav');
        var ground = byId('alertground');
        navDrawerOpen = true;
        if (ground) {
            ground.style.zIndex = '114515';
            ground.style.display = 'block';
            fadeIn('alertground', 20);
        }
        if (nav) {
            nav.style.left = '0';
        }
    }

    function closeNav() {
        var nav = byId('mySidenav');
        navDrawerOpen = false;
        if (nav) {
            nav.style.left = '-260px';
        }
        fadeOut('alertground', 10, function () {
            var ground = byId('alertground');
            if (ground) ground.style.display = 'none';
        });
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

    function ensureGround() {
        var ground = byId('alertground');
        if (!ground) {
            ground = global.document.createElement('div');
            ground.id = 'alertground';
            ground.addEventListener('click', backdropClick);
            global.document.body.appendChild(ground);
        }
        return ground;
    }

    function raiseGround() {
        var ground = ensureGround();
        ground.style.zIndex = '114517';
        ground.style.display = 'block';
        fadeIn(ground, 20);
        return ground;
    }

    function releaseGround() {
        var ground = byId('alertground');
        if (!ground) return;
        if (isNavOpen()) {
            ground.style.zIndex = '114515';
            return;
        }
        fadeOut(ground, 15, function () {
            ground.style.display = 'none';
            ground.style.zIndex = '114515';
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

        if (currentAlert) currentAlert.close(true);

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
            close: function (immediate) {
                if (closed) return;
                closed = true;
                if (currentAlert === api) currentAlert = null;
                var finish = function () {
                    if (el.parentNode) el.parentNode.removeChild(el);
                    if (typeof options.onClose === 'function') options.onClose();
                    releaseGround();
                };
                if (immediate) {
                    finish();
                } else {
                    fadeOut(el, 15, finish);
                }
            }
        };

        raiseGround();
        el.style.display = 'block';
        fadeIn(el, 20);

        currentAlert = api;
        return api;
    }

    /* Legacy API for alerts that are declared as markup in the page. */
    function alertOpen(id) {
        var dlg = byId(id);
        raiseGround();
        if (dlg) {
            dlg.style.display = 'block';
            fadeIn(id, 20);
        }
    }

    function alertClose(id) {
        var dlg = byId(id);
        fadeOut(id, 15, function () {
            if (dlg) dlg.style.display = 'none';
        });
        releaseGround();
    }

    function alertSideClose(id) {
        alertClose(id);
    }

    function backdropClick() {
        if (currentAlert) {
            currentAlert.close();
            return;
        }
        var alerts = global.document.querySelectorAll('.gafalert');
        for (var i = 0; i < alerts.length; i++) {
            if (global.getComputedStyle(alerts[i]).display !== 'none') {
                alertClose(alerts[i].id);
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
        var selector = typeof config.stickyTopbar === 'string' ? config.stickyTopbar : '#topul';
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
        if (ground && !ground.getAttribute('onclick')) {
            ground.addEventListener('click', backdropClick);
        }
        global.document.addEventListener('keydown', function (ev) {
            if (ev.key !== 'Escape' && ev.keyCode !== 27) return;
            if (currentAlert) {
                currentAlert.close();
            } else if (isNavOpen()) {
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
        return GAF;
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
        });
    } else {
        bindVisibility();
        bindStickyTopbar();
        bindBackdropAndJquery();
    }

    var GAF = {
        version: VERSION,
        init: init,
        openNav: openNav,
        closeNav: closeNav,
        isNavOpen: isNavOpen,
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

//以下内容来自Ripplet.JS
!function(e,t){
    "object"==typeof exports&&"undefined"!=typeof module?module.exports=t():"function"==typeof define&&define.amd?define(t):(e="undefined"!=typeof globalThis?globalThis:e||self).ripplet=t()
}

(this,function(){
    "use strict";
    var m,h={
        className:"",
        color:"currentcolor",
        opacity:.1,
        spreadingDuration:".4s",
        spreadingDelay:"0s",
        spreadingTimingFunction:"linear",
        clearing:!0,
        clearingDuration:"1s",
        clearingDelay:"0s",
        clearingTimingFunction:"ease-in-out",
        centered:!1,
        appendTo:"auto"
    },
    
    y=new Map;
    function t(e,n){
        var t=e.currentTarget,i=e.clientX,r=e.clientY;
        if(t instanceof Element){
            var o=n?Object.keys(h).reduce(function(e,t){
                return e[t]=(n.hasOwnProperty(t)?n:h)[t],e
            },{}):h;

            m||((g=document.createElement("div")).innerHTML='<div style="float:left;position:relative;isolation:isolate;pointer-events:none"><div style="position:absolute;overflow:hidden;transform-origin:0 0"><div style="border-radius:50%;transform:scale(0)"></div></div></div>',m=g.firstChild);
            var a=t.getBoundingClientRect();
            if(o.centered&&"false"!==o.centered){
                i=a.left+.5*a.width,r=a.top+.5*a.height
            }else{
                if("number"!=typeof i||"number"!=typeof r)return;
                var l=1/(+getComputedStyle(document.body).zoom||1);i*=l,r*=l
            }
    
            var c=getComputedStyle(t),d=function(e){
                var t=e&&/^var\((--.+)\)$/.exec(e);
                return t?c.getPropertyValue(t[1]):e
            },

            s=function(e,t){
                if(t&&"auto"!==t){
                    return"target"===t?e:"parent"===t?e.parentElement:document.querySelector(t)
                }
            for(;
                e&&(e instanceof SVGElement||e instanceof HTMLInputElement||e instanceof HTMLSelectElement||e instanceof HTMLTextAreaElement||e instanceof HTMLImageElement||e instanceof HTMLHRElement);
            )e=e.parentElement;

            return e
        }

        (t,o.appendTo),p=s.appendChild(m.cloneNode(!0));
        p.style.zIndex=(+c.zIndex||0)+1;
        var f=p.firstChild,u=f.getBoundingClientRect(),e=f.style;
        e.top=a.top-u.top+"px",e.left=a.left-u.left+"px",e.width=a.width+"px",e.height=a.height+"px",e.opacity=d(o.opacity),e.borderTopLeftRadius=c.borderTopLeftRadius,e.borderTopRightRadius=c.borderTopRightRadius,e.borderBottomLeftRadius=c.borderBottomLeftRadius,e.borderBottomRightRadius=c.borderBottomRightRadius,e.clipPath=c.clipPath;
        var u=f.getBoundingClientRect(),g=a.width/u.width,l=a.height/u.height;
        e.transform="scale("+g+","+l+") translate("+(a.left-u.left)+"px,"+(a.top-u.top)+"px)";
        g=Math.max(i-a.left,a.right-i),l=Math.max(r-a.top,a.bottom-r),u=Math.sqrt(g*g+l*l),g=f.firstChild,l=g.style,f=d(o.color);
        return l.backgroundColor=/^currentcolor$/i.test(f)?c.color:f,g.className=o.className,l.width=l.height=u+u+"px","rtl"===getComputedStyle(s).direction?l.marginRight=a.right-i-u+"px":l.marginLeft=i-a.left-u+"px",l.marginTop=r-a.top-u+"px",l.transition="transform "+d(o.spreadingDuration)+" "+d(o.spreadingTimingFunction)+" "+d(o.spreadingDelay)+",opacity "+d(o.clearingDuration)+" "+d(o.clearingTimingFunction)+" "+d(o.clearingDelay),g.addEventListener("transitionend",function(e){
            "opacity"===e.propertyName&&p.parentElement&&p.parentElement.removeChild(p)}),o.clearing&&"false"!==o.clearing?l.opacity="0":((o=y.get(t))||y.set(t,o=new Map),o.set(p,g)),g.offsetWidth,l.transform="",p
        }
    }
        
    t.clear=function(e,t){
        var n,i;
        e?(n=y.get(e))&&(t?((i=n.get(t))&&(i.style.opacity="0"),n.delete(t),0===n.size&&y.delete(e)):(n.forEach(function(e){
            return e.style.opacity="0"
        }),

        y.delete(e))):(y.forEach(function(e){
            return e.forEach(function(e){
                return e.style.opacity="0"
            })
        }),

        y.clear())
    },
        
    t.defaultOptions=h,t._ripplets=y;
    var n=Object.freeze({
        __proto__:null,defaultOptions:h,default:t
    });
        
    return Object.keys(n).forEach(function(e){
        t[e]=n[e]
    }),t
});
