(function () {
  'use strict';
  var body = document.body, page = body.getAttribute('data-page');
  if (!page || body.classList.contains('riso')) return;
  body.classList.add('riso', 'riso-' + page);

  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function textOf(node) {
    var c = node.cloneNode(true);
    $$('.plan-count, .plan-progress, small', c).forEach(function (x) { x.remove(); });
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  var TEXT = '︎';

  var own = Array.prototype.slice.call(body.childNodes).filter(function (n) {
    if (n.nodeType === 1 && (n.classList.contains('plan-hud') || n.classList.contains('plan-io'))) return false;
    if (n.nodeType === 1 && n.tagName === 'SCRIPT') return false;
    return true;
  });

  var sheet = el('div', 'sheet'), mast = el('header', 'masthead'), layout = el('div', 'layout');
  var nav = el('nav', 'index'), navIn = el('div'), main = el('main', 'content');
  nav.setAttribute('aria-label', 'index');
  nav.appendChild(navIn); layout.appendChild(nav); layout.appendChild(main);
  sheet.appendChild(mast); sheet.appendChild(layout);
  own.forEach(function (n) { main.appendChild(n); });
  var io = document.querySelector('.plan-io');
  body.insertBefore(sheet, io ? io.nextSibling : body.firstChild);

  var b1 = el('div', 'ink-block'), b2 = el('div', 'halftone');
  b1.setAttribute('aria-hidden', 'true'); b2.setAttribute('aria-hidden', 'true');
  mast.appendChild(b1); mast.appendChild(b2);
  var h1 = main.querySelector('h1');
  var parts = document.title.split(/\s+[—–-]\s+/);
  var label = parts.length > 1 ? (h1 && textOf(h1) === parts[0].trim() ? parts.slice(1).join(' — ') : parts[0]) : '';
  if (label) mast.appendChild(el('div', 'label', label));
  if (h1) {
    h1.classList.add('misreg');
    h1.setAttribute('data-text', h1.textContent);
    mast.appendChild(h1);
  }
  -
    function navGroup(title, links) {
      if (!links.length) return;
      navIn.appendChild(el('b', null, '§ ' + title));
      links.forEach(function (l) { var a = el('a', null, l.text); a.href = l.href; navIn.appendChild(a); });
    }

  var back = [];
  $$('p', main).forEach(function (p) {
    var a = p.querySelector('a');
    if (a && p.children.length === 1 && /(^|\/)index\.html$/.test(a.getAttribute('href') || '') && textOf(p) === textOf(a)) {
      back.push({ text: textOf(a).replace(/^←\s*/, '←' + TEXT + ' '), href: a.href });
      p.remove();
    }
  });
  navGroup('navigatie', back);

  if (page === 'chapter') {
    navGroup('paragrafen', $$('h2[data-section]', main).map(function (h) {
      var s = h.getAttribute('data-section');
      if (!h.id) h.id = 's' + s;
      return { text: textOf(h).replace(/\s*\(pp?\..*?\)\s*$/, ''), href: '#' + h.id };
    }));
  }
  if (page === 'map') {
    navGroup('hoofdstukken', $$('a[data-chapter]', main).map(function (a) { return { text: textOf(a), href: a.href }; }));
  }
  if (page === 'root') {
    $$('a[data-course-link]', main).forEach(function (a) { var ul = a.closest('ul'); if (ul) ul.classList.add('arrows'); });
  }
  if (!navIn.children.length) { layout.classList.add('no-index'); nav.remove(); }

  $$('p', main).forEach(function (p) {
    if (p.children.length === 1 && p.firstElementChild.tagName === 'I' && textOf(p) === textOf(p.firstElementChild)) p.classList.add('meta', 'page-note');
  });

  $$('table', main).forEach(function (t) {
    var w = el('div', 'table-scroll wide'); t.parentNode.insertBefore(w, t); w.appendChild(t);
    $$('td', t).forEach(function (td) { if (/^[\d\s.,–\-~·/:%u]+(min|u|h|pp?\.)?$/i.test(td.textContent.trim()) && /\d/.test(td.textContent)) td.classList.add('num'); });
  });

  $$('p[data-unlock]', main).forEach(function (p) { p.classList.add('note'); });

  $$('li[data-id]', main).forEach(function (li) {
    var br = li.querySelector(':scope > br');
    if (!br) return;
    var crit = el('span', 'crit'), n = br.nextSibling;
    while (n) { var next = n.nextSibling; crit.appendChild(n); n = next; }
    var first = crit.firstChild;
    if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^\s*✔️?\s*/, '');
    br.replaceWith(crit);
  });

  var walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT), nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(function (t) {
    if (!/\[core\]|⚠/.test(t.textContent) || t.parentNode.closest('.plan-count, script')) return;
    var frag = document.createDocumentFragment();
    t.textContent.split(/(\[core\]|⚠️?)/).forEach(function (part) {
      if (part === '[core]') frag.appendChild(el('span', 'tag', 'core'));
      else if (/^⚠/.test(part)) frag.appendChild(el('span', 'tag', '⚠' + TEXT));
      else if (part) frag.appendChild(document.createTextNode(part));
    });
    t.replaceWith(frag);
  });
})();
