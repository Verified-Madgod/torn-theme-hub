/* Theme Hub for Torn - contrast guard.
 *
 * The CSS files recolour the Torn markup we know about. Anything else - text
 * colours hardcoded by TornTools or another userscript, a new Torn panel -
 * can end up drawn in a colour that no longer reads on the themed panel
 * behind it. This is the safety net: while a theme is on it reads the
 * COMPUTED colours of visible text on the page you are looking at, and where
 * text falls under WCAG AA contrast (4.5:1, or 3:1 for large text) against the
 * background actually behind it, it moves that text's lightness - keeping its
 * hue, so red stays red - until it reads.
 *
 * What it reads: getComputedStyle colours of elements already on this page.
 * What it writes: an inline `color` on the elements it fixes, marked with
 * data-thm-cfix, and put back exactly as it was when the theme goes off.
 * No network, no game data, nothing leaves the page.
 *
 * Limits, on purpose: text over a background IMAGE is skipped (its colour
 * cannot be known), and ::before / ::after content cannot be reached from a
 * script - those need a CSS rule in theme-engine.css.
 */

var TornContrastGuard = (function () {
  'use strict';

  var MIN = 4.5, MIN_LARGE = 3;
  var MARK = 'data-thm-cfix';
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, INPUT: 1, TEXTAREA: 1, SELECT: 1, OPTION: 1, IFRAME: 1, CANVAS: 1, IMG: 1, VIDEO: 1 };
  var FIGHT_LIMIT = 3;        // someone else re-colours a fixed element this often -> leave it be

  var original = new WeakMap();   // el -> { value, priority } of its inline color before we touched it
  var applied = new WeakMap();    // el -> the colour we wrote
  var fights = new WeakMap();     // el -> times its colour was changed back under us
  var running = false;
  var observer = null;
  var roots = [];
  var scheduled = false;
  var pageBg = [255, 255, 255, 1];

  /* ------------------------------------------------------------ colour */

  // getComputedStyle gives rgb()/rgba(), or color(srgb r g b / a) for colours
  // that came from color-mix() - the theme uses both
  function parse(s) {
    if (!s) return null;
    var m = s.match(/^rgba?\(([^)]+)\)/);
    if (m) {
      var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
      return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
    }
    m = s.match(/^color\(srgb\s+([^)]+)\)/);
    if (m) {
      var q = m[1].split(/[\s\/]+/).filter(Boolean).map(parseFloat);
      return [q[0] * 255, q[1] * 255, q[2] * 255, q.length > 3 ? q[3] : 1];
    }
    return null;
  }

  function over(top, under) {
    var a = top[3];
    return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1];
  }

  function hex(c) {
    return '#' + c.slice(0, 3).map(function (v) {
      return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2);
    }).join('');
  }

  // a gradient counts as the average of its colour stops; an image is unknown
  function layerOf(cs) {
    var img = cs.backgroundImage;
    if (img && img !== 'none') {
      if (img.indexOf('url(') !== -1) return 'image';
      var stops = img.match(/rgba?\([^)]+\)|color\(srgb[^)]+\)/g);
      if (stops && stops.length) {
        var sum = [0, 0, 0, 0];
        stops.forEach(function (s) { var c = parse(s) || [0, 0, 0, 0]; for (var i = 0; i < 4; i++) sum[i] += c[i]; });
        return sum.map(function (v) { return v / stops.length; });
      }
    }
    return parse(cs.backgroundColor);
  }

  // the colour actually behind an element: its own background composited over
  // its ancestors', down to the page. Memoised per pass.
  function backdrop(el, cache) {
    if (!el || el.nodeType !== 1) return pageBg;
    if (cache.has(el)) return cache.get(el);
    var layer = layerOf(getComputedStyle(el));
    var out;
    if (layer === 'image') out = null;
    else if (layer && layer[3] >= 0.99) out = layer;
    else {
      var under = backdrop(el.parentElement, cache);
      out = under && (layer && layer[3] > 0 ? over(layer, under) : under);
    }
    cache.set(el, out);
    return out;
  }

  function hasOwnText(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.nodeValue.trim()) return true;
    }
    return false;
  }

  /* ------------------------------------------------------------ fixing */

  function restore(el) {
    var o = original.get(el);
    if (o && o.value) el.style.setProperty('color', o.value, o.priority);
    else el.style.removeProperty('color');
    el.removeAttribute(MARK);
    original.delete(el);
    applied.delete(el);
  }

  function check(el, cache) {
    if (SKIP[el.tagName] || el.namespaceURI !== 'http://www.w3.org/1999/xhtml') return;
    if (!hasOwnText(el) || !el.getClientRects().length) return;
    // "Theme the chat panel" off means chat is Torn's, colours and all
    if (document.documentElement.getAttribute('data-thm-chat') === 'off' && el.closest('#chatRoot')) return;

    if (el.hasAttribute(MARK)) {
      // our colour was replaced by the page itself: count it, and after a few
      // rounds stop fixing this element rather than fight over it
      if (el.style.getPropertyValue('color') !== applied.get(el)) {
        var n = (fights.get(el) || 0) + 1;
        fights.set(el, n);
        original.delete(el);
        el.removeAttribute(MARK);
        if (n >= FIGHT_LIMIT) return;
      } else {
        restore(el);          // judge the element on its own colour again
      }
    }
    if ((fights.get(el) || 0) >= FIGHT_LIMIT) return;

    var cs = getComputedStyle(el);
    if (cs.visibility === 'hidden') return;
    var fg = parse(cs.color);
    if (!fg || fg[3] === 0) return;            // transparent text (gradient-clipped headings etc.)
    var bg = backdrop(el, cache);
    if (!bg) return;                           // text over an image

    var size = parseFloat(cs.fontSize) || 12;
    var bold = (parseInt(cs.fontWeight, 10) || 400) >= 700;
    var min = (size >= 24 || (size >= 18.66 && bold)) ? MIN_LARGE : MIN;
    var shown = over(fg, bg);
    if (tornThemeContrast(shown, bg) >= min) return;

    var fix = tornThemeEnsure(hex(fg), [hex(bg)], min);
    original.set(el, { value: el.style.getPropertyValue('color'), priority: el.style.getPropertyPriority('color') });
    el.style.setProperty('color', fix, 'important');
    applied.set(el, el.style.getPropertyValue('color'));
    el.setAttribute(MARK, '');
  }

  /* ------------------------------------------------------------ scheduling */

  var idle = window.requestIdleCallback || function (fn) {
    return setTimeout(function () { fn({ timeRemaining: function () { return 8; } }); }, 50);
  };

  var work = [];          // elements waiting to be checked, parents before children
  var seen = new Set();

  function schedule() {
    if (scheduled || !running) return;
    scheduled = true;
    idle(flush, { timeout: 500 });
  }

  function flush(deadline) {
    scheduled = false;
    if (!running) return;
    while (roots.length) {
      var r = roots.shift();
      if (!r.isConnected) continue;
      work.push(r);
      Array.prototype.push.apply(work, r.querySelectorAll('*'));
    }
    var cache = new Map();   // styles can change between slices, so one cache per slice
    while (work.length && deadline.timeRemaining() > 1) {
      var batch = work.splice(0, 200);
      for (var i = 0; i < batch.length; i++) {
        var el = batch[i];
        if (seen.has(el) || !el.isConnected) continue;
        seen.add(el);
        check(el, cache);
      }
    }
    // our own writes must not wake the observer - drop exactly those records
    // (nothing else can run during this synchronous slice)
    if (observer) observer.takeRecords();
    if (work.length) schedule();
    else seen = new Set();
  }

  function onMutations(records) {
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      if (r.type === 'childList') {
        for (var j = 0; j < r.addedNodes.length; j++) {
          var n = r.addedNodes[j];
          if (n.nodeType === 1) roots.push(n);
          else if (n.nodeType === 3 && n.parentElement) roots.push(n.parentElement);
        }
      } else if (r.target.nodeType === 1) {
        roots.push(r.target);
        seen.delete(r.target);
      }
    }
    schedule();
  }

  /* ------------------------------------------------------------ control */

  function begin() {
    if (!running || observer || !document.body) return;
    var bg = parse(getComputedStyle(document.body).backgroundColor);
    pageBg = bg && bg[3] > 0 ? bg : [255, 255, 255, 1];
    observer = new MutationObserver(onMutations);
    observer.observe(document.body, {
      childList: true, subtree: true,
      attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open']
    });
    roots.push(document.body);
    schedule();
  }

  function onLoad() {
    // late stylesheets and fonts: look at the whole page once more
    if (running && document.body) { roots.push(document.body); schedule(); }
  }

  function start() {
    if (running) return;
    running = true;
    if (document.body) begin();
    else document.addEventListener('DOMContentLoaded', begin, { once: true });
    window.addEventListener('load', onLoad);
  }

  function stop() {
    running = false;
    if (observer) { observer.disconnect(); observer = null; }
    window.removeEventListener('load', onLoad);
    roots = []; work = []; seen = new Set();
    var fixed = document.querySelectorAll('[' + MARK + ']');
    for (var i = 0; i < fixed.length; i++) restore(fixed[i]);
  }

  return {
    start: start,
    stop: stop,
    restart: function () { stop(); start(); },
    // tests: check everything queued now, without waiting for idle time
    flushNow: function () { flush({ timeRemaining: function () { return Infinity; } }); },
    fixedCount: function () { return document.querySelectorAll('[' + MARK + ']').length; }
  };
})();
