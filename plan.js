/* plan.js — shared engine for all study plans. Written once; plans only contain data attributes.
 *
 * Page types (set on <body>):
 *   <body data-page="root">                      study/index.html, lists courses via <a data-course-link>
 *   <body data-page="map" data-course="slug">     course map, lists chapter files via <a data-chapter>
 *   <body data-page="chapter" data-course="slug"> chapter plan, tasks are <li data-id data-pts data-min [data-stretch]>
 *
 * Section of a task = its id up to the last "-"  (e.g. "4.1-03" -> "4.1", "final-02" -> "final").
 * Section headings: <h2 data-section="4.1">.  Unlock lines: <p data-unlock="4.1">.
 * All state lives in one localStorage key, shared by every page on the same origin.
 */
(function () {
  'use strict';

  // ---------- tunables ----------
  var KEY = 'studyplan.v1';
  var SECTION_BONUS = 10, CHAPTER_BONUS = 25, FREEZE_PRICE = 30;
  var START_FREEZES = 2, MAX_FREEZES = 3, FREEZE_EVERY = 7, DAY_START_HOUR = 4;
  var LEVEL_NAMES = ['Axiom Apprentice', 'Lemma Larva', 'Epsilon Wrangler', 'Delta Dodger',
    'Quantifier Juggler', 'Counterexample Hunter', 'Bound Tightener', 'Limit Chaser',
    'Cauchy Disciple', 'Compactness Connoisseur', 'Hypothesis Hawk', 'Proof Skeleton Whisperer',
    'Dimension Detective', 'Limiting-Case Lord', 'Contrapositive Ninja', 'Lagrangian Tamer',
    'Diagonal Argumentor', 'Hilbert Hotel Manager', 'Banach-Tarski Baker', "Noether's Favourite",
    'Fourier Freestyler', 'Measure Theorist', 'Hamiltonian Hero', 'Zorn Rider',
    'Spectral Sorcerer', 'Category Wizard', 'Grothendieck Groupie', 'Q.E.D. Incarnate'];

  // ---------- time (overridable for tests via window.PLAN_NOW) ----------
  function now() { return window.PLAN_NOW ? window.PLAN_NOW() : Date.now(); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return fmt(new Date(now() - DAY_START_HOUR * 3600e3)); }
  function nextDay(s) { var p = s.split('-'); return fmt(new Date(+p[0], +p[1] - 1, +p[2] + 1)); }

  // ---------- state ----------
  function blank() { return { v: 1, tasks: {}, bonus: {}, days: {}, buys: {} }; }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 1) { ['tasks', 'bonus', 'days', 'buys'].forEach(function (k) { s[k] = s[k] || {}; }); return s; }
    } catch (e) { /* storage unavailable or corrupt */ }
    return blank();
  }
  var state = load(), storageOk = true;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); storageOk = true; }
    catch (e) { storageOk = false; }
  }

  // ---------- derived numbers ----------
  function sumP(obj) { var t = 0; for (var k in obj) t += obj[k].p; return t; }
  function earned() { return sumP(state.tasks) + sumP(state.bonus); }
  function spent() { return Object.keys(state.buys).length * FREEZE_PRICE; }
  function levelThreshold(n) { return 5 * n * (n - 1); }          // L1:0  L2:10  L3:30  L4:60  L5:100 ...
  function levelOf(pts) { var n = 1; while (levelThreshold(n + 1) <= pts) n++; return n; }
  function levelName(n) {
    return n <= LEVEL_NAMES.length ? LEVEL_NAMES[n - 1] : 'Transfinite Being (ω+' + (n - LEVEL_NAMES.length) + ')';
  }

  // Replays history day by day, so results are deterministic and merge-safe.
  function streak() {
    var days = Object.keys(state.days).sort(), t = today();
    var buysOn = {};
    for (var id in state.buys) buysOn[state.buys[id]] = (buysOn[state.buys[id]] || 0) + 1;
    var r = { cur: 0, best: 0, freezes: START_FREEZES, usedToday: false };
    if (!days.length) return r;
    for (var d = days[0]; d <= t; d = nextDay(d)) {
      r.freezes = Math.min(MAX_FREEZES, r.freezes + (buysOn[d] || 0));
      if (state.days[d]) {
        r.cur++; r.best = Math.max(r.best, r.cur);
        if (r.cur % FREEZE_EVERY === 0) r.freezes = Math.min(MAX_FREEZES, r.freezes + 1);
      } else if (d !== t && r.cur > 0) {
        if (r.freezes > 0) r.freezes--; else r.cur = 0;
      }
    }
    r.studiedToday = !!state.days[t];
    return r;
  }

  // ---------- page helpers ----------
  var body = document.body, page = body.getAttribute('data-page'), course = body.getAttribute('data-course');
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function sectionOf(id) { return id.slice(0, id.lastIndexOf('-')); }
  function key(c, id) { return c + '/' + id; }
  function chapterName() { return location.pathname.split('/').pop() || 'index.html'; }
  function el(tag, text) { var e = document.createElement(tag); if (text != null) e.textContent = text; return e; }

  // ---------- HUD (plain HTML, no styling) ----------
  var hud = el('div'), levelUpMsg = '';
  function renderHud() {
    var e = earned(), lv = levelOf(e), s = streak(), spend = e - spent();
    var tasksToday = 0, t = today();
    for (var k in state.tasks) if (state.tasks[k].d === t) tasksToday++;
    hud.innerHTML = '';
    if (levelUpMsg) { var m = el('marquee'); m.appendChild(el('b', levelUpMsg)); hud.appendChild(m); }
    var p = el('p');
    p.appendChild(el('b', 'Level ' + lv + ': ' + levelName(lv)));
    p.appendChild(document.createTextNode(' — ' + e + ' pts (next level at ' + levelThreshold(lv + 1) + ') — ' + spend + ' spendable'));
    p.appendChild(el('br'));
    p.appendChild(document.createTextNode('Streak: ' + s.cur + ' day' + (s.cur === 1 ? '' : 's') +
      (s.studiedToday ? ' (today done)' : (s.cur ? ' (tick 1 task today to extend)' : '')) +
      ' — best: ' + s.best + ' — freezes: ' + s.freezes + '/' + MAX_FREEZES + ' '));
    var buy = el('button', 'Buy freeze (' + FREEZE_PRICE + ' pts)');
    buy.disabled = s.freezes >= MAX_FREEZES || spend < FREEZE_PRICE;
    buy.onclick = function () {
      state.buys[Math.random().toString(36).slice(2, 10)] = today(); save(); renderAll();
    };
    p.appendChild(buy);
    p.appendChild(el('br'));
    p.appendChild(document.createTextNode('Tasks ticked today: ' + tasksToday));
    if (page === 'chapter') {
      var c = countPage();
      p.appendChild(document.createTextNode(' — this file: ' + c.done + '/' + c.total + ' required' +
        (c.stretchTotal ? ', ' + c.stretchDone + '/' + c.stretchTotal + ' stretch' : '')));
    }
    hud.appendChild(p);
    var io = el('p'), ex = el('button', 'Export progress'), im = el('button', 'Import progress');
    ex.onclick = exportUI; im.onclick = importUI;
    io.appendChild(ex); io.appendChild(document.createTextNode(' ')); io.appendChild(im);
    hud.appendChild(io);
    if (location.protocol === 'file:' || !storageOk) {
      hud.appendChild(el('p', 'WARNING: progress may not be saved here. Serve this folder instead: ' +
        'run "python -m http.server" in the study folder and open http://localhost:8000/'));
    }
    hud.appendChild(el('hr'));
  }

  // ---------- export / import (merge, never overwrite) ----------
  var ioBox = el('p');
  function encode(obj) { return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))); }
  function decode(str) { return JSON.parse(decodeURIComponent(escape(atob(str.replace(/\s+/g, ''))))); }
  function exportUI() {
    ioBox.innerHTML = '';
    ioBox.appendChild(el('span', 'Copy this code and paste it into "Import progress" on your other device:'));
    ioBox.appendChild(el('br'));
    var ta = el('textarea'); ta.rows = 4; ta.cols = 80; ta.readOnly = true; ta.value = encode(state);
    ioBox.appendChild(ta); ta.focus(); ta.select();
  }
  function importUI() {
    ioBox.innerHTML = '';
    ioBox.appendChild(el('span', 'Paste a progress code; it is merged with what is here (nothing is lost):'));
    ioBox.appendChild(el('br'));
    var ta = el('textarea'); ta.rows = 4; ta.cols = 80;
    var go = el('button', 'Merge');
    go.onclick = function () {
      try { merge(decode(ta.value)); ioBox.textContent = 'Merged.'; renderAll(); }
      catch (e) { ioBox.appendChild(el('p', 'That code could not be read.')); }
    };
    ioBox.appendChild(ta); ioBox.appendChild(el('br')); ioBox.appendChild(go);
  }
  function merge(other) {
    if (!other || other.v !== 1) throw new Error('bad code');
    ['tasks', 'bonus'].forEach(function (k) {
      for (var id in other[k] || {}) {
        var a = state[k][id], b = other[k][id];
        if (!a || b.d < a.d) state[k][id] = b;    // keep the earliest record
      }
    });
    for (var d in other.days || {}) state.days[d] = 1;
    for (var id in other.buys || {}) state.buys[id] = other.buys[id];
    save();
  }

  // ---------- chapter page ----------
  function countPage() {
    var r = { total: 0, done: 0, stretchTotal: 0, stretchDone: 0 };
    $$('li[data-id]').forEach(function (li) {
      var ticked = !!state.tasks[key(course, li.getAttribute('data-id'))];
      if (li.hasAttribute('data-stretch')) { r.stretchTotal++; if (ticked) r.stretchDone++; }
      else { r.total++; if (ticked) r.done++; }
    });
    return r;
  }
  function updateBonuses() {
    var bySection = {};
    $$('li[data-id]').forEach(function (li) {
      if (li.hasAttribute('data-stretch')) return;
      var id = li.getAttribute('data-id'), s = sectionOf(id);
      bySection[s] = bySection[s] || { total: 0, done: 0 };
      bySection[s].total++;
      if (state.tasks[key(course, id)]) bySection[s].done++;
    });
    var all = true, any = false;
    for (var s in bySection) {
      var k = key(course, 'section:' + s), complete = bySection[s].done === bySection[s].total;
      any = true; if (!complete) all = false;
      if (complete && !state.bonus[k]) state.bonus[k] = { p: SECTION_BONUS, d: today() };
      if (!complete && state.bonus[k]) delete state.bonus[k];
    }
    var ck = key(course, 'chapter:' + chapterName());
    if (any && all && !state.bonus[ck]) state.bonus[ck] = { p: CHAPTER_BONUS, d: today() };
    if (!(any && all) && state.bonus[ck]) delete state.bonus[ck];
    return bySection;
  }
  function renderSections(bySection) {
    $$('[data-section]').forEach(function (h) {
      var s = h.getAttribute('data-section'), c = bySection[s], span = h.querySelector('.plan-count');
      if (!span) { span = el('small'); span.className = 'plan-count'; h.appendChild(span); }
      span.textContent = c ? '  [' + c.done + '/' + c.total + (c.done === c.total ? ' — complete, +' + SECTION_BONUS + ' bonus]' : ']') : '';
    });
    $$('[data-unlock]').forEach(function (p) {
      var c = bySection[p.getAttribute('data-unlock')], mark = p.querySelector('.plan-lock');
      if (!mark) { mark = el('b'); mark.className = 'plan-lock'; p.insertBefore(mark, p.firstChild); }
      mark.textContent = c && c.done === c.total ? '[UNLOCKED] ' : '[locked] ';
    });
  }
  function setupChapter() {
    $$('li[data-id]').forEach(function (li) {
      var id = li.getAttribute('data-id'), k = key(course, id), pts = +li.getAttribute('data-pts') || 1;
      var cb = el('input'); cb.type = 'checkbox'; cb.checked = !!state.tasks[k];
      var flash = el('b');
      cb.onchange = function () {
        var before = levelOf(earned());
        if (cb.checked) { state.tasks[k] = { p: pts, d: today() }; state.days[today()] = 1; flash.textContent = ' +' + pts + '! '; }
        else { delete state.tasks[k]; flash.textContent = ''; }
        updateBonuses(); save();
        var after = levelOf(earned());
        if (after > before) levelUpMsg = '*** LEVEL UP! You are now Level ' + after + ': ' + levelName(after) + ' ***';
        renderAll();
        setTimeout(function () { flash.textContent = ''; }, 1500);
      };
      li.insertBefore(flash, li.firstChild);
      li.insertBefore(document.createTextNode(' '), li.firstChild);
      li.insertBefore(cb, li.firstChild);
      var meta = ' [~' + (li.getAttribute('data-min') || '?') + ' min · ' + pts + ' pt' + (pts === 1 ? '' : 's') +
        (li.hasAttribute('data-stretch') ? ' · stretch, optional' : '') + ']';
      var br = li.querySelector(':scope > br');
      li.insertBefore(el('small', meta), br || null);
    });
  }

  // ---------- map and root pages: progress fetched from the chapter files ----------
  function fetchDoc(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (t) { return new DOMParser().parseFromString(t, 'text/html'); });
  }
  function chapterProgress(url, c) {
    return fetchDoc(url).then(function (doc) {
      var r = { total: 0, done: 0 };
      $$('li[data-id]:not([data-stretch])', doc).forEach(function (li) {
        r.total++; if (state.tasks[key(c, li.getAttribute('data-id'))]) r.done++;
      });
      return r;
    });
  }
  function fmtProgress(r) { return ' — ' + r.done + '/' + r.total + ' (' + (r.total ? Math.floor(100 * r.done / r.total) : 0) + '%)'; }
  function slot(a) {
    var s = a.parentNode.querySelector('.plan-progress');
    if (!s) { s = el('small'); s.className = 'plan-progress'; a.parentNode.insertBefore(s, a.nextSibling); }
    return s;
  }
  function renderMap() {
    $$('a[data-chapter]').forEach(function (a) {
      var s = slot(a);
      chapterProgress(a.href, course).then(function (r) { s.textContent = fmtProgress(r); },
        function () { s.textContent = ' — not planned yet'; });
    });
  }
  function renderRoot() {
    $$('a[data-course-link]').forEach(function (a) {
      var s = slot(a);
      fetchDoc(a.href).then(function (doc) {
        var c = doc.body.getAttribute('data-course');
        var jobs = $$('a[data-chapter]', doc).map(function (ch) {
          return chapterProgress(new URL(ch.getAttribute('href'), a.href).href, c)
            .catch(function () { return { total: 0, done: 0 }; });
        });
        return Promise.all(jobs);
      }).then(function (rs) {
        var t = { total: 0, done: 0 }; rs.forEach(function (r) { t.total += r.total; t.done += r.done; });
        s.textContent = fmtProgress(t) + ' of planned tasks';
      }, function () { s.textContent = ' — could not load'; });
    });
  }

  // ---------- boot ----------
  function renderAll() {
    if (page === 'chapter') {
      $$('li[data-id] > input[type=checkbox]').forEach(function (cb) {
        cb.checked = !!state.tasks[key(course, cb.parentNode.getAttribute('data-id'))];
      });
      renderSections(updateBonuses()); save();
    }
    renderHud();
  }
  body.insertBefore(ioBox, body.firstChild);
  body.insertBefore(hud, body.firstChild);
  if (page === 'chapter') { setupChapter(); updateBonuses(); save(); }
  renderAll();
  if (page === 'map') renderMap();
  if (page === 'root') renderRoot();

  // test hook
  window.Plan = {
    state: function () { return state; }, streak: streak, earned: earned, levelOf: levelOf,
    today: today, merge: merge, encode: encode, decode: decode, reload: function () { state = load(); renderAll(); }
  };
})();
