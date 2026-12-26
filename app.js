/* Interface du jeu Pyramide */
(function () {
  const E = window.PYRAMIDE, M = E.MODES, $ = s => document.querySelector(s);
  const MODE_INFO = {
    1: { name: 'Associations de mots', short: 'Mots', color: '#ff7a6b', icon: 'Aa',
      desc: 'Chaque mot forme une expression avec les deux mots placés sous lui.' },
    2: { name: 'Construction de mots', short: 'Fragments', color: '#ffb938', icon: '+',
      desc: 'Deux fragments reliés doivent former un mot complet.' },
    3: { name: 'Calcul mathématique', short: 'Calcul', color: '#35d0c0', icon: '∑',
      desc: 'Chaque case est le résultat de l\'opération sur les deux cases du dessous.' },
    4: { name: 'Endless', short: 'Endless', color: '#a78bfa', icon: '∞',
      desc: 'Les 3 modes s\'enchaînent sans fin. Une série s\'arrête quand tu épuises tes essais.' }
  };
  const KEY = 'pyramide.v1';
  const fresh = () => ({ stars: { 1: {}, 2: {}, 3: {} }, seenHelp: false, endlessBest: 0, endlessMath: 0, seen: [], lang: 'fr' });
  let save = load();
  let cur = null;   // partie en cours
  let run = null;   // série Endless en cours
  E.setLang(save.lang);
  // historique des niveaux Endless déjà proposés (empreintes), conservé d'une session à l'autre
  const seen = new Set(save.seen);
  function hash(str) { // cyrb53
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) { const ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
  }

  function load() {
    try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return fresh(); }
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
  const starsOf = (m, l) => (save.stars[m] && save.stars[m][l]) || 0;
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const accent = m => document.documentElement.style.setProperty('--accent', MODE_INFO[m].color);
  const levelCount = m => m === M.MATH ? E.MATH_LEVELS : E.LEVELS;
  const PAGE = 50;
  const plural = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');

  // ---------- navigation ----------
  function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.k); toast.k = setTimeout(() => t.classList.remove('on'), 2000); }
  function goHome() { renderHome(); show('home'); }

  // ---------- accueil ----------
  function modeButton(m, progHtml, onclick) {
    const info = MODE_INFO[m], b = document.createElement('button');
    b.className = 'mode'; b.style.setProperty('--mc', info.color);
    b.innerHTML = `<span class="ico">${info.icon}</span><span><b>${info.name}</b><small>${info.desc}</small></span><span class="prog">${progHtml}</span>`;
    b.onclick = onclick;
    return b;
  }
  function renderHome() {
    $('#btnLang').textContent = '🌐 Mots : ' + save.lang.toUpperCase();
    const box = $('#modes'); box.innerHTML = '';
    box.appendChild(modeButton(4, `<strong>${save.endlessBest}</strong><br>record`, () => startEndless()));
    [1, 2, 3].forEach(m => {
      const done = Object.keys(save.stars[m]).filter(l => save.stars[m][l] > 0).length;
      const tot = Object.values(save.stars[m]).reduce((a, b) => a + b, 0);
      box.appendChild(modeButton(m, `<strong>${done}/${levelCount(m)}</strong><br>★ ${tot}`, () => openLevels(m)));
    });
  }
  function openLevels(m, page) {
    cur = { mode: m };
    const count = levelCount(m), pages = Math.ceil(count / PAGE);
    if (page == null) { let f = 1; while (f < count && starsOf(m, f) > 0) f++; page = Math.floor((f - 1) / PAGE); }
    page = Math.max(0, Math.min(pages - 1, page));
    accent(m);
    $('#lvTitle').textContent = MODE_INFO[m].name;
    $('#lvTag').textContent = '';
    $('#lvHint').textContent = 'Termine un niveau pour débloquer le suivant';
    const ex = $('#lvExtra'); ex.innerHTML = '';
    if (m === M.MATH) {
      const b = document.createElement('button');
      b.className = 'mode'; b.style.setProperty('--mc', MODE_INFO[3].color);
      b.innerHTML = `<span class="ico">∞</span><span><b>Endless Calcul</b><small>Des pyramides toujours nouvelles : jamais deux fois la même, jamais l'un des 30 premiers niveaux, et la difficulté monte jusqu'au niveau .</small></span><span class="prog"><strong>${save.endlessMath}</strong><br>record</span>`;
      b.onclick = () => startEndless(M.MATH);
      ex.appendChild(b);
    }
    if (pages > 1) {
      const bar = document.createElement('div'); bar.className = 'pager';
      const mk = (txt, to, off) => { const x = document.createElement('button'); x.textContent = txt; x.disabled = off; x.onclick = () => openLevels(m, to); return x; };
      const lab = document.createElement('span'); lab.textContent = 'Niveaux ' + (page * PAGE + 1) + ' – ' + Math.min(count, (page + 1) * PAGE);
      bar.append(mk('«', 0, page === 0), mk('‹', page - 1, page === 0), lab, mk('›', page + 1, page === pages - 1), mk('»', pages - 1, page === pages - 1));
      ex.appendChild(bar);
    }
    const g = $('#lvGrid'); g.innerHTML = '';
    for (let l = page * PAGE + 1; l <= Math.min(count, (page + 1) * PAGE); l++) {
      const s = starsOf(m, l), unlocked = l === 1 || starsOf(m, l - 1) > 0 || s > 0;
      const b = document.createElement('button');
      b.className = 'lv' + (s ? ' done' : '') + (unlocked ? '' : ' lock');
      b.innerHTML = `${unlocked ? l : ''}<small>${'★'.repeat(s)}</small>`;
      if (unlocked) b.onclick = () => startLevel(m, l);
      g.appendChild(b);
    }
    show('levels');
  }

  // ---------- lancement d'une partie ----------
  function rule(p) {
    const tail = ' 📌 = case fixe.';
    if (p.mode === M.WORDS) {
      const ex = p.lang === 'en' ? 'at last, at risk' : 'petit pain, petit four';
      return `Chaque mot forme une expression avec chacun des 2 mots sous lui, lue de haut en bas (${ex}). Les ● sont de simples repères.` + tail;
    }
    if (p.mode === M.FRAG) return 'Deux fragments reliés doivent former un vrai mot (dans un sens ou dans l\'autre). Les ● sont de simples repères.' + tail;
    const only = p.ops.every(o => o === '+');
    const disg = p.labels ? ' Certaines cases sont des expressions à calculer (touche ⓘ pour la légende).' : '';
    return (only ? 'Chaque case est la somme des deux cases du dessous.' : 'Chaque rangée suit l\'opérateur indiqué à gauche.') + disg + ' Les = sont de simples repères.' + tail;
  }

  function begin(m, p, meta, quiet) {
    accent(m);
    const T = E.topoOf(p);
    cur = Object.assign({ mode: m, p, vals: p.start.slice(), sel: -1, moves: 0, tries: p.tries, hints: 3, hintsUsed: 0, hist: [], done: false,
      marks: T.edges.map(() => false) }, meta);
    $('#gTitle').textContent = cur.endless ? '∞ ' + cur.step + ' · ' + MODE_INFO[m].short : MODE_INFO[m].short + ' · Niveau ' + cur.level;
    $('#gPar').textContent = '';
    $('#gRule').textContent = rule(p);
    $('#gRule').classList.toggle('tap', !!p.legend);
    buildBoard();
    show('game');
    requestAnimationFrame(() => { layout(); refresh(); });
    if (cur.endless && !cur.only && !quiet) toast(MODE_INFO[m].name);
  }
  function startLevel(m, l) {
    const p = E.makePuzzle(m, l);
    if (!p) { toast('Impossible de générer ce niveau'); return; }
    begin(m, p, { level: l });
  }
  const metaOf = () => cur.endless ? { endless: true, step: cur.step, only: cur.only } : { level: cur.level };

  // ---------- Endless ----------
  const pickMode = prev => { const o = [1, 2, 3].filter(x => x !== prev); return o[Math.floor(Math.random() * o.length)]; };
  // Calcul seul : la difficulté continue de monter au-delà du niveau 30
  const maxDiff = () => run && run.only === M.MATH ? E.MATH_LEVELS : E.LEVELS;
  const difficulty = k => Math.min(maxDiff(), 1 + Math.floor((k - 1) * 1.4));
  // Un niveau Endless n'est jamais un des 30 niveaux normaux ni un niveau déjà proposé.
  // Si l'espace des petites grilles est épuisé, on passe à la difficulté supérieure.
  function genEndless(m, k) {
    const normal = E.normalSigs(m);
    for (let d = difficulty(k); d <= maxDiff(); d++) {
      for (let t = 0; t < 80; t++) {
        const p = E.makePuzzle(m, d, 1 + Math.floor(Math.random() * 1e9));
        if (!p) continue;
        const sig = E.signature(p), h = hash(sig);
        if (normal.has(sig) || seen.has(h)) continue;
        seen.add(h); save.seen.push(h);
        if (save.seen.length > 20000) seen.delete(save.seen.shift());
        persist();
        return p;
      }
    }
    return null;
  }
  function startEndless(only) { run = { step: 1, only: only || 0, next: only || pickMode(0) }; playEndless(); }
  function playEndless() {
    const m = run.only || run.next, p = genEndless(m, run.step);
    if (!p) { toast('Impossible de générer le niveau'); if (run.only) openLevels(run.only); else goHome(); return; }
    run.next = run.only || pickMode(m);
    begin(m, p, { endless: true, step: run.step, only: run.only });
  }
  const exitTo = g => (g.endless && !g.only) ? goHome() : openLevels(g.mode);
  const recordKey = () => run && run.only ? 'endlessMath' : 'endlessBest';

  // ---------- plateau ----------
  function cellText(v) {
    if (typeof v === 'number') return String(v);
    return cur.mode === M.WORDS ? v.charAt(0).toUpperCase() + v.slice(1) : v;
  }

  function buildBoard() {
    const p = cur.p, T = E.topoOf(p), b = $('#board');
    b.innerHTML = '';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    b.appendChild(svg);
    cur.lines = T.edges.map(() => { const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); svg.appendChild(ln); return ln; });
    cur.opBadges = [];
    if (cur.mode === M.MATH) p.ops.forEach(o => { const d = document.createElement('div'); d.className = 'opb'; d.textContent = o; b.appendChild(d); cur.opBadges.push(d); });
    cur.tokens = cur.vals.map((v, i) => {
      const d = document.createElement('button');
      d.className = 'cell' + (p.movable[i] ? '' : ' fixed');
      d.textContent = p.labels ? p.labels[i] : cellText(v);
      d.dataset.slot = i;
      d.onclick = () => tap(+d.dataset.slot);
      b.appendChild(d);
      return d;
    });
    cur.slotOf = cur.tokens.map((_, i) => i);
    // repères ● : un par lien (mots / fragments) ou un par calcul (mode 3)
    cur.handles = [];
    if (cur.mode === M.MATH) T.triples.forEach((t, k) => cur.handles.push({ edges: [2 * k, 2 * k + 1], a: t.p, b: null }));
    else T.edges.forEach((e, k) => cur.handles.push({ edges: [k], a: e[0], b: e[1] }));
    cur.handles.forEach(h => {
      const el = document.createElement('button');
      el.className = 'lk'; el.setAttribute('aria-label', 'Repère'); el.innerHTML = '<i></i>';
      el.onclick = () => tapMark(h);
      b.appendChild(el); h.el = el;
    });
  }

  let geo = null;
  function layout() {
    if (!cur || !cur.p) return;
    const n = cur.p.rows, wrap = $('#boardWrap');
    if (!wrap.clientWidth || !wrap.clientHeight) return;
    const T = E.topoOf(cur.p), tree = !!T.tree;
    const availW = Math.min(wrap.clientWidth, 540), availH = wrap.clientHeight;
    let cw, ch, gapY, stepX, W, H, pos, wOf, left = 0;
    if (tree) {
      const gapX = 5; gapY = n >= 4 ? 26 : 30;
      W = availW;
      wOf = s => Math.min(104, Math.floor(W / (1 << T.cells[s].r)) - gapX);
      ch = Math.max(34, Math.min(56, Math.floor((availH - 6 - (n - 1) * gapY) / n)));
      const stepY = ch + gapY; H = (n - 1) * stepY + ch;
      pos = i => { const c = T.cells[i], w = wOf(i); return { x: W / (1 << c.r) * (c.c + 0.5) - w / 2, y: c.r * stepY }; };
      geo = { ch, stepY };
    } else {
      left = cur.mode === M.MATH ? 26 : 0; const gapX = 8; gapY = n >= 6 ? 22 : 26;
      cw = Math.floor((availW - left - 4) / n) - gapX + gapX / n;
      cw = Math.max(40, Math.min(cw, 92));
      ch = Math.max(40, Math.min(Math.round(cw * 0.78), 60));
      const maxH = (availH - 6 - (n - 1) * gapY) / n;
      if (maxH < ch) ch = Math.max(34, Math.floor(maxH));
      stepX = cw + gapX; const stepY = ch + gapY;
      W = left + n * stepX - gapX; H = (n - 1) * stepY + ch;
      wOf = () => cw;
      pos = i => { const c = T.cells[i]; return { x: left + (W - left) / 2 + (c.c - c.r / 2) * stepX - cw / 2, y: c.r * stepY }; };
      geo = { ch, stepY };
    }
    const b = $('#board'); b.style.width = W + 'px'; b.style.height = H + 'px';
    const svg = b.querySelector('svg'); svg.setAttribute('width', W); svg.setAttribute('height', H);
    Object.assign(geo, { pos, wOf });
    cur.tokens.forEach((_, k) => placeToken(k));
    T.edges.forEach((e, k) => {
      const a = pos(e[0]), c = pos(e[1]), ln = cur.lines[k];
      ln.setAttribute('x1', a.x + wOf(e[0]) / 2); ln.setAttribute('y1', a.y + ch / 2);
      ln.setAttribute('x2', c.x + wOf(e[1]) / 2); ln.setAttribute('y2', c.y + ch / 2);
    });
    cur.handles.forEach(h => {
      const A = pos(h.a), ax = A.x + wOf(h.a) / 2, y = A.y + ch + gapY / 2;
      let x = ax, w = 34;
      if (h.b != null) {
        const cx = pos(h.b).x + wOf(h.b) / 2; x = (ax + cx) / 2;
        w = tree ? Math.max(18, Math.min(34, Math.abs(cx - ax) - 1)) : Math.min(34, stepX / 2 - 2);
      }
      h.el.style.width = w + 'px'; h.el.style.height = gapY + 'px';
      h.el.style.transform = `translate(${x - w / 2}px,${y - gapY / 2}px)`;
    });
    cur.opBadges.forEach((d, r) => { d.style.transform = `translate(0px,${r * geo.stepY + ch / 2 - 11}px)`; });
  }
  window.addEventListener('resize', layout);

  function placeToken(k) {
    const t = cur.tokens[k], s = cur.slotOf[k], p = geo.pos(s), w = geo.wOf(s);
    t.style.width = w + 'px'; t.style.height = geo.ch + 'px';
    t.style.transform = `translate(${p.x}px,${p.y}px)`;
    t.dataset.slot = s;
    const lines = t.textContent.split('\n'), len = Math.max(...lines.map(s => s.length));
    let fs = Math.max(9, Math.min(cur.mode === M.MATH ? 24 : 19, (w - 8) / (Math.max(len, 3) * 0.62), (geo.ch - 6) / (lines.length * 1.1)));
    t.style.fontSize = fs + 'px';
    while (fs > 7 && (t.scrollWidth > t.clientWidth || t.scrollHeight > t.clientHeight)) { fs -= 0.5; t.style.fontSize = fs + 'px'; }
  }

  const tokenAt = slot => cur.slotOf.indexOf(slot);
  const markedH = h => h.edges.every(k => cur.marks[k]);

  function refresh() {
    cur.lines.forEach((ln, k) => ln.classList.toggle('mark', cur.marks[k]));
    let n = 0;
    cur.handles.forEach(h => {
      const on = markedH(h); if (on) n++;
      h.el.classList.toggle('on', on);
      h.el.firstChild.textContent = cur.mode === M.MATH ? '=' : '';
    });
    cur.tokens.forEach((t, k) => t.classList.toggle('sel', cur.slotOf[k] === cur.sel));
    $('#gOk').textContent = n + '/' + cur.handles.length;
    $('#gMoves').textContent = cur.moves;
    $('#gTries').textContent = cur.tries + '/' + cur.p.tries;
    $('#gTries').parentNode.classList.toggle('low', cur.tries === 1 && !cur.done);
    $('#hintLeft').textContent = '(' + cur.hints + ')';
    $('#bHint').disabled = cur.hints <= 0 || cur.done;
    $('#bUndo').disabled = !cur.hist.length || cur.done;
    $('#bConfirm').disabled = cur.done;
  }

  // ---------- actions ----------
  function tap(slot) {
    if (cur.done) return;
    if (!cur.p.movable[slot]) { const t = cur.tokens[tokenAt(slot)]; t.classList.remove('shake'); void t.offsetWidth; t.classList.add('shake'); buzz(20); return; }
    if (cur.sel === -1) { cur.sel = slot; buzz(8); refresh(); return; }
    if (cur.sel === slot) { cur.sel = -1; refresh(); return; }
    doSwap(cur.sel, slot, true);
  }

  function doSwap(a, b, count) {
    const ta = tokenAt(a), tb = tokenAt(b);
    cur.slotOf[ta] = b; cur.slotOf[tb] = a;
    [cur.vals[a], cur.vals[b]] = [cur.vals[b], cur.vals[a]];
    if (count) { cur.hist.push([a, b]); cur.moves++; }
    cur.sel = -1;
    placeToken(ta); placeToken(tb);
    buzz(12);
    refresh();
  }

  // les ● ne vérifient rien : ils servent seulement de repère visuel
  function tapMark(h) {
    if (cur.done) return;
    const v = !markedH(h);
    h.edges.forEach(k => cur.marks[k] = v);
    buzz(8);
    refresh();
  }

  function confirmGrid() {
    if (cur.done) return;
    cur.sel = -1;
    if (E.check(cur.p, cur.vals).solved) { win(); return; }
    cur.tries--;
    buzz([30, 40, 30]);
    const b = $('#board'); b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
    refresh();
    if (cur.tries <= 0) fail();
    else toast('Pas encore ! Il te reste ' + plural(cur.tries, 'essai'));
  }

  function undo() {
    if (!cur.hist.length || cur.done) return;
    const [a, b] = cur.hist.pop(); cur.moves = Math.max(0, cur.moves - 1);
    doSwap(a, b, false);
  }
  function hint() {
    if (cur.hints <= 0 || cur.done) return;
    const h = E.hint(cur.p, cur.vals);
    if (!h) { toast('Plus rien à échanger : confirme ta grille !'); return; }
    cur.hints--; cur.hintsUsed++;
    h.forEach(s => { const t = cur.tokens[tokenAt(s)]; t.classList.remove('hint'); void t.offsetWidth; t.classList.add('hint'); });
    const game = cur;
    setTimeout(() => { if (cur === game && !game.done) { game.hist.push([h[0], h[1]]); game.moves++; doSwap(h[0], h[1], false); } }, 700);
    refresh();
  }
  // « Reset » remet la grille de départ mais garde les essais et les indices déjà utilisés
  function resetBoard() {
    if (!cur || !cur.p || cur.done) return;
    const keep = { tries: cur.tries, hints: cur.hints, hintsUsed: cur.hintsUsed };
    begin(cur.mode, cur.p, metaOf(), true);
    Object.assign(cur, keep); refresh();
  }
  const replay = () => begin(cur.mode, cur.p, metaOf());

  // ---------- fin de partie ----------
  function stars() {
    const wrong = cur.p.tries - cur.tries;
    return 3 - Math.min(2, wrong + (cur.hintsUsed > 0 ? 1 : 0));
  }
  function closeSheet() { $('#sheetWin').classList.remove('on'); }

  function win() {
    cur.done = true; refresh();
    const p = cur.p, game = cur, s = stars(), wrong = p.tries - cur.tries;
    if (cur.endless) { const rk = recordKey(); if (cur.step > save[rk]) { save[rk] = cur.step; persist(); } }
    else if (s > starsOf(cur.mode, cur.level)) { save.stars[cur.mode][cur.level] = s; persist(); }
    const links = E.describe(p, cur.vals).map(x => `<li>${x}</li>`).join('');
    const detail = `${plural(cur.moves, 'échange')} · ${wrong ? plural(wrong, 'essai') + ' raté' + (wrong > 1 ? 's' : '') : 'du premier coup'}${cur.hintsUsed ? ' · ' + plural(cur.hintsUsed, 'indice') : ''}`;
    const title = cur.endless ? `Niveau ${cur.step} réussi !` : ['', 'Bien joué !', 'Très bien !', 'Parfait !'][s];
    const sub = cur.endless ? `${detail}<br>${cur.only ? '' : 'Prochain : ' + MODE_INFO[run.next].name + ' · '}record ${save[recordKey()]}` : detail;
    const buttons = cur.endless
      ? `<button class="big alt" id="wMenu">${cur.only ? 'Niveaux' : 'Accueil'}</button><button class="big" id="wNext">Suivant ›</button>`
      : '<button class="big alt" id="wMenu">Niveaux</button><button class="big alt" id="wRetry">Rejouer</button>' + (cur.level < levelCount(cur.mode) ? '<button class="big" id="wNext">Suivant ›</button>' : '');
    setTimeout(() => {
      if (cur !== game) return;
      $('#winBox').innerHTML = `<h3>${title}</h3>
        <div class="stars">${[1, 2, 3].map(i => `<i class="${i <= s ? 'on' : ''}">★</i>`).join('')}</div>
        <p class="sub">${sub}</p><ul class="links">${links}</ul><div class="row">${buttons}</div>`;
      $('#sheetWin').classList.add('on');
      $('#wMenu').onclick = () => { closeSheet(); exitTo(game); };
      if ($('#wRetry')) $('#wRetry').onclick = () => { closeSheet(); replay(); };
      if ($('#wNext')) $('#wNext').onclick = () => {
        closeSheet();
        if (game.endless) { run.step++; playEndless(); } else startLevel(game.mode, game.level + 1);
      };
      buzz([30, 40, 60]);
    }, 650);
  }

  // plus d'essais : la solution s'affiche sur la grille, puis une fenêtre la résume
  function fail() {
    cur.done = true; cur.sel = -1; refresh();
    const game = cur, sol = cur.p.solution, vals = cur.vals.slice(), steps = [];
    for (let a = 0; a < vals.length; a++) {
      if (vals[a] === sol[a]) continue;
      let b = -1;
      for (let j = a + 1; j < vals.length; j++) if (vals[j] === sol[a] && vals[j] !== sol[j]) { b = j; break; }
      if (b < 0) continue;
      [vals[a], vals[b]] = [vals[b], vals[a]]; steps.push([a, b]);
    }
    toast('Plus d\'essais : voici la solution');
    steps.forEach(([a, b], k) => setTimeout(() => { if (cur === game) doSwap(a, b, false); }, 900 + k * 450));
    setTimeout(() => { if (cur === game) showFail(game); }, 900 + steps.length * 450 + 1300);
  }
  function showFail(game) {
    const links = E.describe(game.p, game.vals).map(x => `<li class="fail">${x}</li>`).join('');
    const done = game.endless ? game.step - 1 : 0;
    const title = game.endless ? 'Fin de série' : 'Raté…';
    const sub = game.endless ? `${plural(done, 'niveau')} réussi${done > 1 ? 's' : ''} · record ${save[recordKey()]}` : 'Voici la solution. Retente ta chance !';
    const buttons = game.endless
      ? `<button class="big alt" id="wMenu">${game.only ? 'Niveaux' : 'Accueil'}</button><button class="big" id="wRetry">Nouvelle série</button>`
      : '<button class="big alt" id="wMenu">Niveaux</button><button class="big" id="wRetry">Réessayer</button>';
    $('#winBox').innerHTML = `<h3 class="bad">${title}</h3><p class="sub">${sub}</p><ul class="links">${links}</ul><div class="row">${buttons}</div>`;
    $('#sheetWin').classList.add('on');
    $('#wMenu').onclick = () => { closeSheet(); exitTo(game); };
    $('#wRetry').onclick = () => { closeSheet(); if (game.endless) startEndless(game.only); else replay(); };
  }

  // ---------- aide ----------
  function openHelp() {
    $('#helpBox').innerHTML = `<h3>Comment jouer</h3>
      <p class="sub">Chaque niveau est une pyramide dont certaines cases sont mélangées.<br>1. Touche deux cases mobiles pour les échanger (les cases 📌 sont fixes).<br>2. Les points ● entre les cases sont de simples repères : touche-les pour marquer un lien dont tu es sûr, ils ne vérifient rien.<br>3. Quand ta grille te semble juste, appuie sur <b>Confirmer</b>.<br>Tu as un nombre limité d'essais : s'ils sont épuisés, la solution s'affiche.</p>
      <h4 style="color:#ff7a6b">Aa · Associations de mots</h4>
      <p>Un arbre d'expressions : chaque mot forme une expression avec chacun des deux mots placés sous lui, lue de haut en bas. Ex. <span class="ex">at → last → minute → detail</span> (at last, last minute, minute detail). Le bouton « Mots » de l'accueil change la langue (FR / EN).</p>
      <h4 style="color:#ffb938">+ · Construction de mots</h4>
      <p>Deux fragments reliés doivent former un mot complet : <span class="ex">DÉ + POSER</span><span class="ex">CON + TENIR</span></p>
      <h4 style="color:#35d0c0">∑ · Calcul mathématique</h4>
      <p>Chaque case vaut l'opération indiquée appliquée aux deux cases du dessous : <span class="ex">3 + 4 = 7</span></p>
      <h4 style="color:#a78bfa">∞ · Endless</h4>
      <p>Les 3 modes s'enchaînent, de plus en plus difficiles. La série s'arrête quand tu épuises tes essais sur un niveau. Ton record est sauvegardé. Dans Calcul, un Endless dédié (en haut de la liste des niveaux) ne propose jamais deux fois la même pyramide, ni l'un des 30 premiers niveaux, et la difficulté monte jusqu'au niveau 1000.
      </p>
      <h4 style="color:#35d0c0">∑ · 1000 niveaux de calcul</h4>
      <p>Du simple + jusqu'aux puissances, racines, factorielles, PGCD/PPCM, restes, logarithmes et matrices 2×2. Dès le niveau 61, certaines cases sont des expressions à calculer (ex. <span class="ex">5!</span> = 120, <span class="ex">√49</span> = 7) : touche le texte de règle pour voir la légende.</p>
      <h4>Étoiles</h4>
      <p>3★ si tu réussis du premier coup sans indice. Chaque essai raté ou l'usage d'un indice coûte une étoile.</p>
      <div class="row"><button class="big" id="hClose" style="--accent:#ffb938">C'est parti</button></div>`;
    $('#sheetHelp').classList.add('on');
    $('#hClose').onclick = () => { $('#sheetHelp').classList.remove('on'); save.seenHelp = true; persist(); };
  }

  function openLegend() {
    if (!cur || !cur.p || !cur.p.legend) return;
    $('#helpBox').innerHTML = '<h3>Légende</h3><p class=\"sub\">' + cur.p.legend.split(' · ').join('<br>') + '</p><div class=\"row\"><button class=\"big\" id=\"hClose\" style=\"--accent:#35d0c0\">OK</button></div>';
    $('#sheetHelp').classList.add('on');
    $('#hClose').onclick = () => $('#sheetHelp').classList.remove('on');
  }
  $('#gRule').onclick = openLegend;

  // ---------- événements ----------
  $('#btnHelp').onclick = openHelp;
  $('#btnLang').onclick = () => { save.lang = save.lang === 'fr' ? 'en' : 'fr'; E.setLang(save.lang); persist(); renderHome(); toast(save.lang === 'fr' ? 'Mots en français' : 'Words in English'); };
  $('#btnReset').onclick = () => { if (confirm('Effacer toute la progression ?')) { const l = save.lang; save = fresh(); seen.clear(); save.lang = l; save.seenHelp = true; persist(); renderHome(); } };
  $('#lvBack').onclick = goHome;
  $('#gBack').onclick = () => exitTo(cur);
  $('#bUndo').onclick = undo; $('#bHint').onclick = hint; $('#bReset').onclick = resetBoard; $('#bConfirm').onclick = confirmGrid;
  $('#sheetHelp').addEventListener('click', e => { if (e.target.id === 'sheetHelp') { $('#sheetHelp').classList.remove('on'); save.seenHelp = true; persist(); } });

  renderHome();
  if (!save.seenHelp) setTimeout(openHelp, 400);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
