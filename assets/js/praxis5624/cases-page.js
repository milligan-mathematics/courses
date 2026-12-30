/* Praxis PLT: Grades 7-12 (5624): written practice with case histories. Runs in the browser; answers stay in localStorage.
   Depends on cases.js. Addresses: #case=3 opens one case. */
(function () {
  'use strict';
  var root = document.getElementById('plt-cases'), C = (window.PXD || {}).cases; if (!root || !C) return;
  var KEY = 'pxd5624.cases.v1', mem = null, timer = null, cur = null, tick = 0;
  var SCORE = { 2: 'Thorough: answers every part, with reasons supported by the case', 1: 'Basic: answers only part of the question, or gives weak reasons', 0: 'Misses the question, misreads the case, or has no support from it' };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function $(s, e) { return (e || root).querySelector(s); }
  function $$(s, e) { return Array.prototype.slice.call((e || root).querySelectorAll(s)); }
  function load() { try { var o = JSON.parse(window.localStorage.getItem(KEY)); if (o && o.cases) return o; } catch (e) { /* private mode */ } return mem || { cases: {}, name: '' }; }
  var S = load();
  function save() { try { window.localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { mem = S; } }
  function st(n) { return S.cases[n] || (S.cases[n] = { a: ['', ''], shown: [false, false], parts: [{}, {}], score: [null, null], t: 0 }); }
  function words(s) { var m = String(s).trim().match(/\S+/g); return m ? m.length : 0; }
  function mmss(t) { var m = Math.floor(t / 60), s = t % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
  function status(n) {
    var c = S.cases[n]; if (!c) return 'Not started';
    if (c.score[0] != null && c.score[1] != null) return 'Scored: ' + (c.score[0] + c.score[1]) + ' of 4';
    return c.a[0].trim() || c.a[1].trim() || c.shown[0] || c.shown[1] ? 'In progress' : 'Not started';
  }
  function byN(n) { return C.filter(function (c) { return c.n === n; })[0]; }

  function list() {
    stop(); cur = null;
    var h = '<div class="eyebrow"><a href="../resources/" style="color:inherit">A Milligan Mathematics resource</a> &middot; open to anyone</div><h1 id="plt-h1" tabindex="-1">Praxis PLT Case Histories</h1>';
    h += '<p class="lede">Practice for the written part of Principles of Learning and Teaching: Grades 7&ndash;12 (5624): read a case, answer two questions, then score your answers the way the test does.</p>';
    h += '<div class="facts"><div class="fact"><b>25%</b><span>of the test is written answers</span></div><div class="fact"><b>2 cases</b><span>on the test, with four questions in all</span></div><div class="fact"><b>0, 1, or 2</b><span>points for each answer</span></div><div class="fact"><b>About 12 min</b><span>a question is a sensible plan (yours to set; the 2 hours are shared with 70 multiple-choice questions)</span></div></div>';
    h += '<h2>Choose a case</h2><p>Two cases make a test-length set. The pairs below cover the content areas in the way the test does.</p>';
    [[1, 2], [3, 4], [5, 6]].forEach(function (p, i) {
      h += '<h3 class="setname">Set ' + (i + 1) + '</h3><div class="modes">';
      p.forEach(function (n) { var c = byN(n);
        h += '<div class="mode"><span class="tag">Case ' + n + ' &middot; ' + esc(c.grade) + ' ' + esc(c.subject) + '</span><h3 style="margin:0">' + esc(c.title) + '</h3><p>' + c.qs.map(function (q) { return esc(q.topic); }).join('; ') + '</p><p class="stat">' + status(n) + '</p><a class="btn" href="#case=' + n + '">' + (status(n) === 'Not started' ? 'Start' : 'Open') + ' case ' + n + '</a></div>'; });
      h += '</div>'; });
    h += '<h2>How to write an answer that earns a 2</h2><div class="card"><ol class="how"><li><b>Read the questions before the case.</b> Then read the case looking for evidence.</li><li><b>Count what is asked.</b> &ldquo;TWO strategies, and explain each&rdquo; is four things, and leaving one out is an easy way to lose a point.</li><li><b>Be specific.</b> Say what the teacher would do so that a reader could picture it. &ldquo;Use group work&rdquo; is not enough.</li><li><b>Use the case.</b> Tie each reason to a detail about these students or this lesson.</li><li><b>Say why it works.</b> Name the principle in plain words. You don\'t have to cite a theorist.</li><li><b>Accept the question.</b> If it says &ldquo;assume that she continues to use groups,&rdquo; don\'t argue for ending them.</li></ol><p style="margin:.6rem 0 0">A short, complete answer beats a long one with a missing part. Spelling and polish are not what is being scored.</p></div>';
    h += '<div class="card note"><h3>Please read</h3><ul class="how"><li><b>Your answers stay in this browser.</b> Nothing is sent anywhere. You can copy or download them to share with your instructor, who can tell you much more than a self-score.</li><li><b>About the cases.</b> The teachers and students are fictional. The cases, questions, and sample answers are original, written to the public ETS outline with AI assistance, and are not ETS items. The 0 to 2 scale follows the ETS scoring guide in brief; read the full guide in the <a href="https://praxis.ets.org/test/principles-of-learning-and-teaching-plt-grades-7-12-5624.html" target="_blank" rel="noopener">ETS Study Companion</a>. Praxis is a registered trademark of Educational Testing Service, which is not affiliated with this page.</li><li><b>The other 75%.</b> Practice the multiple-choice part with the <a href="praxis-plt-diagnostic.html">PLT diagnostic</a>.</li></ul></div>';
    root.innerHTML = '<div class="pxd">' + h + '</div>';
  }

  function guide(c, i) {
    var q = c.qs[i], s = st(c.n), h = '<div class="guide">';
    h += '<h4>1. Check your answer for each part</h4><div class="parts">' + q.parts.map(function (p, k) { return '<label><input type="checkbox" data-part="' + i + ':' + k + '"' + (s.parts[i][k] ? ' checked' : '') + '><span>' + p + '</span></label>'; }).join('') + '</div>';
    h += '<h4>2. Compare with other good ideas</h4><p class="small mute">These are not the only right answers. A different idea is fine if it fits the case and you explain why it would work.</p><dl class="ideas">' + q.ideas.map(function (d) { return '<dt>' + d[0] + '</dt><dd>' + d[1] + '</dd>'; }).join('') + '</dl>';
    h += '<h4>3. Read the sample answers</h4>' + [2, 1, 0].map(function (k) { var x = q['s' + k]; return '<details class="more"><summary>An answer that would earn a ' + k + '</summary><div class="body"><blockquote>' + x[0] + '</blockquote><p><b>Why it is a ' + k + ':</b> ' + x[1] + '</p></div></details>'; }).join('');
    h += '<h4 id="sc' + i + '">4. Score your answer</h4><div class="scorepick" role="radiogroup" aria-labelledby="sc' + i + '">' + [2, 1, 0].map(function (k) { return '<label><input type="radio" name="score' + i + '" value="' + k + '"' + (s.score[i] === k ? ' checked' : '') + '><b>' + k + '</b><span>' + SCORE[k] + '</span></label>'; }).join('') + '</div>';
    return h + '</div>';
  }
  function qhtml(c, i) {
    var q = c.qs[i], s = st(c.n);
    return '<section class="qcard wq" data-q="' + i + '"><div class="qmeta"><span class="chip">Question ' + (i + 1) + ' of 2</span><span class="chip">' + esc(q.topic) + '</span></div><div class="stem">' + q.prompt + '</div>' +
      '<label class="sr" for="wa' + i + '">Your answer to question ' + (i + 1) + '</label><textarea id="wa' + i + '" data-ans="' + i + '" rows="9" placeholder="Write your answer here.">' + esc(s.a[i]) + '</textarea>' +
      '<div class="toolrow"><span class="mute small wc" aria-live="off">' + words(s.a[i]) + ' words</span>' + (s.shown[i] ? '' : '<button class="btn sm noprint" data-act="show" data-i="' + i + '">I\'m done: show the scoring guide</button>') + '<span class="small ask noprint" role="alert"></span></div>' + (s.shown[i] ? guide(c, i) : '') + '</section>';
  }
  function shareHtml(c) {
    return '<section class="card noprint"><h3>Share your answers</h3><label class="field" style="max-width:24rem">Your name <span class="hint">(optional)</span><input type="text" id="plt-name" value="' + esc(S.name) + '"></label><div class="toolrow"><button class="btn" data-act="copy">Copy both answers</button><button class="btn alt" data-act="download">Download as .txt</button><button class="btn ghost" data-act="print">Print this case</button><button class="btn ghost" data-act="reset">Start this case over</button><span class="toast" role="status"></span></div></section>';
  }
  function open(n) {
    var c = byN(n); if (!c) { list(); return; } cur = c; var s = st(n);
    var next = byN(n + 1), h = '<div class="qbar noprint"><a class="btn ghost sm" href="#">&larr; All cases</a><span class="prog">Case ' + n + '</span><span class="timer" style="margin-left:auto" aria-label="Time on this case">' + mmss(s.t) + '</span><span class="mute small">time on this case (plan on about 25 min)</span></div>';
    h += '<div class="eyebrow">Case ' + n + ' &middot; ' + esc(c.grade) + ' ' + esc(c.subject) + '</div><h1 id="plt-h1" tabindex="-1">' + esc(c.title) + '</h1>';
    h += '<div class="split"><div class="docs" tabindex="0" aria-label="Case history">' + c.docs.map(function (d) { return '<section><h2>' + esc(d[0]) + '</h2>' + d[1] + '</section>'; }).join('') + '</div><div class="work2">' +
      '<p class="mute small">Answer both questions. You don\'t need to name theories, but your answers should rest on accepted principles of teaching and learning.</p>' + qhtml(c, 0) + qhtml(c, 1) + shareHtml(c) + (next ? '<p class="noprint"><a href="#case=' + (n + 1) + '">Next: Case ' + (n + 1) + ', ' + esc(next.title) + ' &rarr;</a></p>' : '') + '</div></div>';
    root.innerHTML = '<div class="pxd wide">' + h + '</div>';
    $$('textarea[data-ans]').forEach(grow); start();
  }
  function grow(t) { t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight + 4, 210) + 'px'; }
  function start() { stop(); timer = setInterval(function () { if (!cur || document.hidden) return; var s = st(cur.n); if (s.shown[0] && s.shown[1]) return; s.t++; var e = $('.timer'); if (e) e.textContent = mmss(s.t); if (++tick % 10 === 0) save(); }, 1000); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }

  function plain(h) { var d = document.createElement('div'); d.innerHTML = h.replace(/<li>/g, '\n- ').replace(/<\/p>/g, '\n'); return d.textContent.trim(); }
  function report() {
    var c = cur, s = st(c.n), L = ['PRAXIS 5624 PLT 7-12: WRITTEN PRACTICE', 'Case ' + c.n + ': ' + c.title, 'Name: ' + (S.name || '(not given)'), 'Time: ' + mmss(s.t), ''];
    c.qs.forEach(function (q, i) { L.push('QUESTION ' + (i + 1) + ' (' + q.topic + ')', plain(q.prompt), '', 'ANSWER (' + words(s.a[i]) + ' words)', s.a[i].trim() || '(blank)', '', 'Self-score: ' + (s.score[i] == null ? 'not scored' : s.score[i] + ' of 2'), ''); });
    return L.join('\n');
  }
  function flash(m) { var t = $('.toast'); if (t) { t.textContent = m; setTimeout(function () { t.textContent = ''; }, 3500); } }
  function copy(txt) {
    function old() { var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* ignore */ } document.body.removeChild(ta); flash(ok ? 'Copied.' : 'Copy failed. Use Download.'); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(function () { flash('Copied.'); }, old); else old();
  }
  root.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || !cur) return; var s = st(cur.n), act = b.dataset.act, i = +b.dataset.i;
    if (act === 'show') {
      if (words(s.a[i]) < 10 && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Show it anyway'; $('.ask', b.parentNode).textContent = 'Try an answer first. You will learn more from the guide with your own answer beside it.'; return; }
      s.shown[i] = true; save(); var sec = $('.wq[data-q="' + i + '"]'), tmp = document.createElement('div'); tmp.innerHTML = qhtml(cur, i); sec.parentNode.replaceChild(tmp.firstChild, sec); grow($('#wa' + i)); var g = $('.wq[data-q="' + i + '"] .guide h4'); g.setAttribute('tabindex', '-1'); g.focus({ preventScroll: true });
    } else if (act === 'copy') copy(report());
    else if (act === 'download') { var u = URL.createObjectURL(new Blob([report() + '\n'], { type: 'text/plain' })), a = document.createElement('a'); a.href = u; a.download = 'plt-case-' + cur.n + '.txt'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); document.body.removeChild(a); }, 500); flash('Downloaded.'); }
    else if (act === 'print') window.print();
    else if (act === 'reset') { if (window.confirm('Erase your answers and scores for this case?')) { delete S.cases[cur.n]; save(); open(cur.n); window.scrollTo(0, 0); } }
  });
  root.addEventListener('input', function (e) {
    var t = e.target; if (t.id === 'plt-name') { S.name = t.value; save(); return; }
    if (t.dataset.ans != null && cur) { st(cur.n).a[+t.dataset.ans] = t.value; $('.wc', t.closest('.wq')).textContent = words(t.value) + ' words'; grow(t); save(); }
  });
  root.addEventListener('change', function (e) {
    var t = e.target; if (!cur) return; var s = st(cur.n);
    if (t.dataset.part) { var p = t.dataset.part.split(':'); s.parts[+p[0]][+p[1]] = t.checked; save(); }
    else if (/^score/.test(t.name)) { s.score[+t.name.slice(5)] = +t.value; save(); }
  });
  function route(first) { var m = location.hash.match(/^#case=(\d+)$/); if (m) open(+m[1]); else list(); if (first !== true) { window.scrollTo(0, 0); var f = $('#plt-h1'); if (f) f.focus({ preventScroll: true }); } }
  window.addEventListener('hashchange', route); window.addEventListener('pagehide', save); route(true);
})();
