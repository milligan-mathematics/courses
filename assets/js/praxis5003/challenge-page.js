/* Praxis 5003 challenge problems: page renderer (MATH 253 final review, Dec 2026).
   Needs topics-5003.js and figures.js (from the diagnostic) and challenge-items.js. Renders into #pxc-root.
   Each card: problem, choices you can click to mark the class's pick, then Nudge / Answer / Solution reveals.
   Topic picker: choose any topics; the address becomes #topics=NO2,NO8,... so a practice set can be bookmarked or shared.
   Full screen: one problem per screen, laid out for a 16:9 display and sized so the question and every choice fit
   (keys: arrows move, N nudge, A answer, S solution, F full screen on/off, Esc close). */
(function () {
  var PXC = window.PXC || {}, PXD = window.PXD || {};
  var root = document.getElementById('pxc-root');
  if (!root || !PXC.items) return;
  var items = PXC.items;
  var AREAS = (PXD.areas || []).map(function (a) { return { id: a.id, title: a.title, short: a.short, pct: a.pct }; });
  var TOPICS = PXD.topics || [];
  var state = { area: 'all', level: 'all', topics: [], pickOpen: false, show: null };

  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function byId(id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i]; return null; }
  function topicOf(q) { return TOPICS.filter(function (t) { return t.id === q.topic; })[0]; }
  function areaOf(q) { var t = topicOf(q); return t ? t.area : q.topic.replace(/\d+$/, ''); }
  function visible() {
    return items.filter(function (q) {
      var where = state.topics.length ? state.topics.indexOf(q.topic) >= 0 : (state.area === 'all' || areaOf(q) === state.area);
      return where && (state.level === 'all' || q.level === state.level);
    });
  }
  function kind(q) {
    if (q.type === 'num') return 'Numeric entry';
    if (q.type === 'multi') return /\bTWO\b/.test(q.stem) ? 'Choose two' : 'Select all that apply';
    return 'Choose one';
  }
  function levelChip(q) {
    return q.level === 'stretch' ? '<span class="chip pxc-stretch" title="A step past what the test asks">Stretch</span>'
      : '<span class="chip pxc-hard" title="The hard end of what the 5003 asks">Hard Praxis</span>';
  }
  /* keep inline math and the punctuation after it on one line (no lone '.' at the start of a line) */
  function nb(s) { return String(s).replace(/(?<![\\$])\$(?!\$)([^$]+?)(?<!\\)\$(?!\$)([.,;:?!]+)/g, '<span class="nw">$$$1$$$2</span>'); }
  function plainLen(s) { return String(s).replace(/<[^>]+>/g, '').replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}$]/g, '').length; }

  /* ---------------- MathJax ---------------- */
  function typeset(el, done, tries) {
    tries = tries || 0;
    var M = window.MathJax;
    if (M && M.typesetPromise) {
      var go = function () {
        try { M.typesetPromise([el]).then(function () { if (done) done(); }, function () { if (done) done(); }); } catch (e) { if (done) done(); }
      };
      if (M.startup && M.startup.promise) M.startup.promise.then(go); else go();
    } else if (tries < 80) setTimeout(function () { typeset(el, done, tries + 1); }, 250);
    else if (done) done();
  }

  /* ---------------- pieces of a problem ---------------- */
  function figureHTML(q) {
    if (!q.figure || !PXD.renderFigure) return '';
    if (q.figure.type === 'rawsvg') /* a data display drawn by hand: keep the chart styles, not the geometry ones */
      return '<figure class="pxd-fig">' + q.figure.svg.replace('<svg', '<svg role="img" aria-label="' + q.figure.alt.replace(/"/g, '&quot;') + '"') + '</figure>';
    try { return PXD.renderFigure(q.figure); } catch (e) { return '<p class="mute small">[figure could not be drawn: ' + e.message + ']</p>'; }
  }
  function choicesHTML(q) {
    if (q.type === 'num') return '<div class="pxc-num"><span class="pxc-box" aria-hidden="true"></span>' + (q.unit ? ' ' + q.unit : '') + '</div>';
    var h = '<div class="choices' + (q.type === 'multi' ? ' multi' : '') + '">';
    q.choices.forEach(function (c, i) {
      h += '<div class="choice" role="button" tabindex="0" data-i="' + i + '" aria-pressed="false"><span class="ltr">' + 'ABCDEF'[i] + '</span><span class="txt">' + nb(c) + '</span></div>';
    });
    return h + '</div>';
  }
  function hintHTML(q) { return '<div class="pxc-hint" hidden><b>Nudge.</b> ' + nb(q.hint) + '</div>'; }
  function ansHTML(q) { return '<div class="pxc-ans" hidden><b>Answer:</b> ' + q.answerText + '</div>'; }
  function solInner(q) { return nb(q.explain) + (q.discuss ? '<div class="pxc-discuss"><b>Talk about it.</b> ' + nb(q.discuss) + '</div>' : ''); }

  function cardHTML(q) {
    var h = '<article class="qcard pxc-card" id="' + q.id + '" data-id="' + q.id + '">';
    h += '<div class="qmeta"><span class="pxc-id">' + q.id + '</span>' + levelChip(q) + '<span class="chip">' + kind(q) + '</span>';
    if (q.calc) h += '<span class="chip calc">Calculator helps</span>';
    h += '<button type="button" class="btn ghost sm pxc-go" data-present="' + q.id + '" title="Show this problem full screen, one at a time">Full screen</button></div>';
    h += '<div class="stem">' + nb(q.stem) + '</div>' + figureHTML(q) + choicesHTML(q);
    h += '<div class="pxc-reveal">' +
      '<button type="button" class="btn alt sm" data-show="hint" aria-expanded="false">Nudge</button>' +
      '<button type="button" class="btn alt sm" data-show="ans" aria-expanded="false">Answer</button>' +
      '<button type="button" class="btn alt sm" data-show="sol" aria-expanded="false">Solution</button></div>';
    h += hintHTML(q) + ansHTML(q) + '<div class="pxc-sol" hidden>' + solInner(q) + '</div>';
    return h + '</article>';
  }

  /* ---------------- topic selection and the address ---------------- */
  function readHash() {
    var m = /^#topics=([A-Z0-9,]+)$/.exec(location.hash || '');
    if (!m) return false;
    state.topics = m[1].split(',').filter(function (id) { return TOPICS.some(function (t) { return t.id === id; }); });
    return true;
  }
  function writeHash() {
    var url = location.pathname + location.search + (state.topics.length ? '#topics=' + state.topics.join(',') : '');
    try { history.replaceState(null, '', url); } catch (e) { /* ignore */ }
  }
  function setTopics(list) {
    state.topics = TOPICS.map(function (t) { return t.id; }).filter(function (id) { return list.indexOf(id) >= 0; });
    writeHash();
  }

  /* ---------------- the page ---------------- */
  function countIn(area) { return items.filter(function (q) { return area === 'all' || areaOf(q) === area; }).length; }
  function countTopic(id) { return items.filter(function (q) { return q.topic === id; }).length; }
  function render() {
    var vis = visible(), h = '';
    h += '<p class="eyebrow">MATH 253 &middot; Final review</p>';
    h += '<h1>Praxis 5003 Challenge Problems</h1>';
    h += '<p class="lede">' + items.length + ' problems that are harder than a typical question on the Praxis Elementary Education: Mathematics (5003) test, two or three for each topic in the <a href="praxis-5003-diagnostic.html">diagnostic</a>. They are meant to be worked together: try one in your group, argue about it, and then check.</p>';
    h += '<div class="card warm pxc-how"><b>How to use them.</b> Work the problem before you open anything. Click a choice to mark your group&rsquo;s pick. If you are stuck, open the <b>Nudge</b>; when you are ready, check the <b>Answer</b>, and then read the <b>Solution</b>, which names the traps. ' +
      '<span class="chip pxc-hard">Hard Praxis</span> problems are at the hard end of what the test asks. <span class="chip pxc-stretch">Stretch</span> problems go a step past the test; they are here because they are worth arguing about.</div>';

    h += '<div class="pxc-bar" role="group" aria-label="Choose problems">';
    h += '<div class="pxc-chips"><span class="pxc-lab">Show</span>';
    [{ id: 'all', short: 'All' }].concat(AREAS).forEach(function (a) {
      var on = !state.topics.length && state.area === a.id;
      h += '<button type="button" class="pxc-f' + (on ? ' on' : '') + '" data-area="' + a.id + '" aria-pressed="' + on + '">' + (a.short || a.title) + ' <span class="n">' + countIn(a.id) + '</span></button>';
    });
    h += '<button type="button" class="pxc-f pxc-pickbtn' + (state.topics.length ? ' on' : '') + '" data-pick="1" aria-expanded="' + state.pickOpen + '">' +
      (state.topics.length ? 'Your topics: ' + state.topics.join(', ') : 'Pick topics') + ' <span class="caret" aria-hidden="true">' + (state.pickOpen ? '&#9652;' : '&#9662;') + '</span></button>';
    h += '</div><div class="pxc-chips"><span class="pxc-lab">Level</span>';
    [['all', 'Both'], ['hard', 'Hard Praxis'], ['stretch', 'Stretch']].forEach(function (l) {
      h += '<button type="button" class="pxc-f' + (state.level === l[0] ? ' on' : '') + '" data-level="' + l[0] + '" aria-pressed="' + (state.level === l[0]) + '">' + l[1] + '</button>';
    });
    h += '<span class="pxc-sp"></span><button type="button" class="btn sm" data-present-first="1"' + (vis.length ? '' : ' disabled') + '>Full screen: these ' + vis.length + '</button>' +
      '<button type="button" class="btn ghost sm" data-allans="1">Show all answers</button></div></div>';

    if (state.pickOpen) {
      h += '<div class="card pxc-picker"><p class="pxc-pickhead"><b>Pick the topics for a practice set.</b> The page then shows only those problems, and the page&rsquo;s address remembers the set, so you can bookmark it or post the link.</p><div class="pxc-pickgrid">';
      AREAS.forEach(function (a) {
        var ts = TOPICS.filter(function (t) { return t.area === a.id; });
        h += '<fieldset><legend>' + a.title + ' <button type="button" class="pxc-mini" data-pickarea="' + a.id + '">all</button></legend>';
        ts.forEach(function (t) {
          h += '<label class="pxc-tp"><input type="checkbox" data-topic="' + t.id + '"' + (state.topics.indexOf(t.id) >= 0 ? ' checked' : '') + '> <span class="pxc-tid">' + t.id + '</span> ' + t.title + ' <span class="n">' + countTopic(t.id) + '</span></label>';
        });
        h += '</fieldset>';
      });
      h += '</div><div class="pxc-chips"><button type="button" class="btn sm" data-pickdone="1">Done</button>' +
        '<button type="button" class="btn ghost sm" data-pickclear="1"' + (state.topics.length ? '' : ' disabled') + '>Clear</button>' +
        '<button type="button" class="btn ghost sm" data-copylink="1"' + (state.topics.length ? '' : ' disabled') + '>Copy link to this set</button><span class="small mute pxc-copied" aria-live="polite"></span></div></div>';
    }

    if (!vis.length) h += '<p class="mute">No problems match. Pick at least one topic, or choose All.</p>';
    AREAS.forEach(function (a) {
      var inArea = vis.filter(function (q) { return areaOf(q) === a.id; });
      if (!inArea.length) return;
      h += '<section class="pxc-area"><h2>' + a.title + ' <span class="mute pxc-pct">about ' + a.pct + '% of the test</span></h2>';
      TOPICS.filter(function (t) { return t.area === a.id; }).forEach(function (t) {
        var qs = inArea.filter(function (q) { return q.topic === t.id; });
        if (!qs.length) return;
        h += '<h3 class="pxc-topic"><span class="pxc-tid">' + t.id + '</span> ' + t.title + '</h3>';
        qs.forEach(function (q) { h += cardHTML(q); });
      });
      h += '</section>';
    });
    h += '<p class="small mute pxc-foot">These problems are original, drafted with AI help for this class. Every answer was checked by computer and by a separate solving pass. If you think a key is wrong, say so in class: that is a good argument to have.</p>';
    root.innerHTML = h;
    typeset(root);
  }

  /* ---------------- reveals and choice marking ---------------- */
  function reveal(card, what, force) {
    if (!card) return;
    var q = byId(card.getAttribute('data-id'));
    var box = $('.pxc-' + what, card);
    if (!box) return;
    var show = force != null ? force : box.hidden;
    box.hidden = !show;
    var btns = $$('[data-show="' + what + '"]', card);
    if (overlay && overlay.contains(card)) btns = btns.concat($$('.pxc-sbar [data-show="' + what + '"]', overlay));
    btns.forEach(function (b) { b.setAttribute('aria-expanded', String(show)); b.classList.toggle('on', show); });
    if (what === 'ans' && q.type !== 'num') {
      var key = q.type === 'multi' ? q.answer : [q.answer];
      $$('.choice', card).forEach(function (c) {
        var i = +c.getAttribute('data-i'), picked = c.classList.contains('picked');
        c.classList.toggle('right', show && key.indexOf(i) >= 0);
        c.classList.toggle('wrong', show && picked && key.indexOf(i) < 0);
      });
    }
    if (overlay && overlay.contains(card)) fitShow();
  }
  function pick(choice) {
    var card = choice.closest('.pxc-card'), q = byId(card.getAttribute('data-id'));
    if (q.type === 'mc') $$('.choice', card).forEach(function (c) { if (c !== choice) { c.classList.remove('picked'); c.setAttribute('aria-pressed', 'false'); } });
    var on = !choice.classList.contains('picked');
    choice.classList.toggle('picked', on);
    choice.setAttribute('aria-pressed', String(on));
    var ans = $('.pxc-ans', card);
    if (ans && !ans.hidden) reveal(card, 'ans', true);
  }

  /* ---------------- full screen: one problem per 16:9 screen ---------------- */
  var overlay = null, resizeTimer = null;
  function layoutFor(q) {
    if (q.figure) return 'split';
    var stem = plainLen(q.stem);
    if (q.type === 'num') return 'stack';
    var longest = Math.max.apply(null, q.choices.map(plainLen));
    if (longest <= 14 && stem < 420) return 'stack grid4';
    if (longest <= 44 && stem < 320) return 'stack grid2';
    return 'split';
  }
  function slideHTML(q) {
    var lay = layoutFor(q), wide = lay === 'split';
    var h = '<article class="pxc-card pxc-slide ' + lay + '" data-id="' + q.id + '">';
    h += '<div class="pxc-sq"><div class="pxc-sqin"><div class="stem">' + nb(q.stem) + '</div>' + figureHTML(q) + (wide ? hintHTML(q) : '') + '</div></div>';
    /* the solution covers the whole slide, or only the answer side when there is a figure to keep in view */
    var sol = '<div class="pxc-sol" hidden><div class="pxc-solin"><p class="pxc-solans"><b>Answer:</b> ' + q.answerText + '</p>' + solInner(q) + '</div>' +
      '<button type="button" class="btn ghost sm pxc-solback" data-show="sol">Back to the problem</button></div>';
    h += '<div class="pxc-sa"><div class="pxc-sain">' + choicesHTML(q) + (wide ? '' : hintHTML(q)) + ansHTML(q) + '</div>' + (q.figure ? sol : '') + '</div>';
    if (!q.figure) h += sol;
    return h + '</article>';
  }
  function barHTML(p, q) {
    var t = topicOf(q);
    return '<div class="pxc-sbar"><div class="pxc-sinfo"><b>' + (p.i + 1) + ' of ' + p.list.length + '</b><span>' + q.id + (t ? ' &middot; ' + t.title : '') + '</span>' +
      levelChip(q) + '<span class="chip">' + kind(q) + '</span></div><div class="pxc-sbtns">' +
      '<button type="button" class="btn ghost sm" data-pmove="-1" title="Previous (left arrow)"' + (p.i === 0 ? ' disabled' : '') + '>&larr;</button>' +
      '<button type="button" class="btn ghost sm" data-pmove="1" title="Next (right arrow)"' + (p.i === p.list.length - 1 ? ' disabled' : '') + '>&rarr;</button>' +
      '<button type="button" class="btn alt sm" data-show="hint" title="N">Nudge</button>' +
      '<button type="button" class="btn alt sm" data-show="ans" title="A">Answer</button>' +
      '<button type="button" class="btn alt sm" data-show="sol" title="S">Solution</button>' +
      '<button type="button" class="btn ghost sm" data-fs="1" title="F">' + (document.fullscreenElement ? 'Exit full screen' : 'Full screen') + '</button>' +
      '<button type="button" class="btn sm" data-pclose="1" title="Esc">Close</button></div></div>';
  }
  function openShow(id) {
    var list = visible(), ids = list.map(function (q) { return q.id; });
    if (ids.indexOf(id) < 0) { list = items.slice(); ids = list.map(function (q) { return q.id; }); }
    state.show = { list: list, i: Math.max(0, ids.indexOf(id)), back: document.activeElement };
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'pxd pxc pxc-show';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Challenge problem, full screen');
      overlay.setAttribute('tabindex', '-1');
      document.body.appendChild(overlay);
      overlay.addEventListener('click', onClick);
    }
    document.documentElement.classList.add('pxc-noscroll');
    enterFullscreen();
    drawShow();
  }
  function drawShow() {
    var p = state.show, q = p.list[p.i];
    overlay.innerHTML = '<div class="pxc-stage">' + slideHTML(q) + '</div>' + barHTML(p, q);
    sizeFigures(overlay);
    fitShow();
    typeset(overlay, fitShow);
    try { overlay.focus({ preventScroll: true }); } catch (e) { /* ignore */ } /* keys work from anywhere; no focus ring on the projector */
  }
  function sizeFigures(el) { /* figures scale with the text: width in em from the drawing's shape */
    $$('.pxd-fig svg', el).forEach(function (s) {
      var vb = s.viewBox && s.viewBox.baseVal, r = vb && vb.height ? vb.width / vb.height : 1.5;
      s.style.width = Math.min(30, 12 * r).toFixed(2) + 'em';
    });
  }
  function fits(el) { return el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1; }
  function fitsW(el) { return el.scrollWidth <= el.clientWidth + 1; }
  function bestSize(box, parts, lo, hi, wide) { /* largest font size (px) at which box and its parts fit (wide: width-only parts) */
    var best = lo;
    for (var k = 0; k < 12; k++) {
      var mid = (lo + hi) / 2;
      box.style.fontSize = mid + 'px';
      if (parts.every(fits) && (wide || []).every(fitsW)) { best = mid; lo = mid; } else hi = mid;
    }
    box.style.fontSize = best + 'px';
    return best;
  }
  function fitShow() {
    if (!overlay) return;
    var slide = $('.pxc-slide', overlay);
    if (!slide) return;
    var stage = $('.pxc-stage', overlay), cap = Math.max(18, Math.min(stage.clientHeight / 20, stage.clientWidth / 34));
    var size = bestSize(slide, [slide].concat($$('.pxc-sq, .pxc-sa', slide)), 10, cap, $$('.stem, .choice .txt, .pxc-ans, .pxc-hint', slide));
    slide.setAttribute('data-fit', size.toFixed(1));
    var sol = $('.pxc-sol', slide);
    if (sol && !sol.hidden) {
      var inner = $('.pxc-solin', sol);
      var s2 = bestSize(inner, [inner], 10, Math.min(cap, 44));
      sol.setAttribute('data-fit', s2.toFixed(1));
    }
  }
  function enterFullscreen() {
    var el = document.documentElement;
    if (document.fullscreenElement || !el.requestFullscreen) return;
    try { var pr = el.requestFullscreen(); if (pr && pr.catch) pr.catch(function () { }); } catch (e) { /* ignore */ }
  }
  function exitFullscreen() {
    if (!document.fullscreenElement || !document.exitFullscreen) return;
    try { var pr = document.exitFullscreen(); if (pr && pr.catch) pr.catch(function () { }); } catch (e) { /* ignore */ }
  }
  function toggleFullscreen() { if (document.fullscreenElement) exitFullscreen(); else enterFullscreen(); }
  function closeShow() {
    if (!overlay) return;
    var id = state.show && state.show.list[state.show.i].id, back = state.show && state.show.back;
    overlay.remove(); overlay = null; state.show = null;
    document.documentElement.classList.remove('pxc-noscroll');
    exitFullscreen();
    var card = id && document.getElementById(id);
    if (card) card.scrollIntoView({ block: 'start' });
    if (back && back.focus) try { back.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }
  function moveShow(d) {
    var p = state.show; if (!p) return;
    var j = p.i + d; if (j < 0 || j >= p.list.length) return;
    p.i = j; drawShow();
  }
  document.addEventListener('fullscreenchange', function () {
    if (!overlay) return;
    var b = $('[data-fs]', overlay); if (b) b.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
    setTimeout(fitShow, 60);
  });
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(fitShow, 120); });

  /* ---------------- events ---------------- */
  function onClick(e) {
    var t = e.target.closest('button, .choice');
    if (!t || t.disabled) return;
    if (t.classList.contains('choice')) return pick(t);
    if (t.hasAttribute('data-show')) return reveal(t.closest('.pxc-card') || (overlay && $('.pxc-card', overlay)), t.getAttribute('data-show'));
    if (t.hasAttribute('data-present')) return openShow(t.getAttribute('data-present'));
    if (t.hasAttribute('data-present-first')) { var v = visible(); if (v.length) openShow(v[0].id); return; }
    if (t.hasAttribute('data-pmove')) return moveShow(+t.getAttribute('data-pmove'));
    if (t.hasAttribute('data-pclose')) return closeShow();
    if (t.hasAttribute('data-fs')) return toggleFullscreen();
    if (t.hasAttribute('data-area')) { state.area = t.getAttribute('data-area'); setTopics([]); render(); return; }
    if (t.hasAttribute('data-level')) { state.level = t.getAttribute('data-level'); render(); return; }
    if (t.hasAttribute('data-pick')) { state.pickOpen = !state.pickOpen; render(); return; }
    if (t.hasAttribute('data-pickdone')) { state.pickOpen = false; render(); return; }
    if (t.hasAttribute('data-pickclear')) { setTopics([]); render(); return; }
    if (t.hasAttribute('data-pickarea')) {
      var ids = TOPICS.filter(function (x) { return x.area === t.getAttribute('data-pickarea'); }).map(function (x) { return x.id; });
      var allOn = ids.every(function (id) { return state.topics.indexOf(id) >= 0; });
      setTopics(allOn ? state.topics.filter(function (id) { return ids.indexOf(id) < 0; }) : state.topics.concat(ids));
      render(); return;
    }
    if (t.hasAttribute('data-copylink')) {
      var msg = $('.pxc-copied', root), url = location.href;
      var said = function (s) { if (msg) msg.textContent = s; };
      try { navigator.clipboard.writeText(url).then(function () { said('Copied.'); }, function () { said(url); }); } catch (err) { said(url); }
      return;
    }
    if (t.hasAttribute('data-allans')) {
      var showAll = t.getAttribute('aria-pressed') !== 'true';
      $$('.pxc-card', root).forEach(function (c) { reveal(c, 'ans', showAll); });
      t.setAttribute('aria-pressed', String(showAll));
      t.textContent = showAll ? 'Hide all answers' : 'Show all answers';
    }
  }
  root.addEventListener('click', onClick);
  root.addEventListener('change', function (e) {
    var cb = e.target.closest('input[data-topic]');
    if (!cb) return;
    var id = cb.getAttribute('data-topic');
    setTopics(cb.checked ? state.topics.concat([id]) : state.topics.filter(function (x) { return x !== id; }));
    render();
    var again = $('input[data-topic="' + id + '"]', root); if (again) again.focus();
  });
  document.addEventListener('keydown', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('choice') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(e.target); return; }
    if (!state.show || e.altKey || e.ctrlKey || e.metaKey) return;
    var card = $('.pxc-card', overlay), k = e.key.toLowerCase();
    if (k === 'escape') closeShow();
    else if (k === 'arrowright' || k === 'pagedown') { e.preventDefault(); moveShow(1); }
    else if (k === 'arrowleft' || k === 'pageup') { e.preventDefault(); moveShow(-1); }
    else if (k === 'n' || k === 'h') reveal(card, 'hint');
    else if (k === 'a') reveal(card, 'ans');
    else if (k === 's') reveal(card, 'sol');
    else if (k === 'f') toggleFullscreen();
  });
  window.addEventListener('hashchange', function () { if (readHash()) render(); });

  var fromHash = readHash();
  render();
  if (!fromHash && location.hash && byId(location.hash.slice(1))) {
    var el = document.getElementById(location.hash.slice(1));
    if (el) setTimeout(function () { el.scrollIntoView({ block: 'start' }); }, 300);
  }
})();
