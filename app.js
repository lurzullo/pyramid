/* Interface du jeu Pyramide */
(function () {
  const E = window.PYRAMIDE, M = E.MODES, $ = s => document.querySelector(s);
  const MODE_INFO = {
    1: { name: 'Associations de mots', short: 'Mots', color: '#ff7a6b', icon: 'Aa',
      desc: 'Deux mots reliés doivent former une association ou une expression.' },
    2: { name: 'Construction de mots', short: 'Fragments', color: '#ffb938', icon: '+',
      desc: 'Deux fragments reliés doivent former un mot complet.' },
    3: { name: 'Calcul mathématique', short: 'Calcul', color: '#35d0c0', icon: '∑',
      desc: 'Chaque case est le résultat de l\'opération sur les deux cases du dessous.' },
    4: { name: 'Endless', short: 'Endless', color: '#a78bfa', icon: '∞',
      desc: 'Les 3 modes s\'enchaînent sans fin, de plus en plus difficiles.' }
  };
  const KEY = 'pyramide.v1';
  const fresh = () => ({ stars: { 1: {}, 2: {}, 3: {} }, seenHelp: false, endlessBest: 0 });
  let save = load();
  let cur = null;   // partie en cours
  let run = null;   // série Endless en cours

  function load() {
    try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return fresh(); }
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
  const starsOf = (m, l) => (save.stars[m] && save.stars[m][l]) || 0;
  const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const accent = m => document.documentElement.style.setProperty('--accent', MODE_INFO[m].color);

  // ---------- navigation ----------
  function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.k); toast.k = setTimeout(() => t.classList.remove('on'), 1900); }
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
    const box = $('#modes'); box.innerHTML = '';
    box.appendChild(modeButton(4, `<strong>${save.endlessBest}</strong><br>record`, startEndless));
    [1, 2, 3].forEach(m => {
      const done = Object.keys(save.stars[m]).filter(l => save.stars[m][l] > 0).length;
      const tot = Object.values(save.stars[m]).reduce((a, b) => a + b, 0);
      box.appendChild(modeButton(m, `<strong>${done}/${E.LEVELS}</strong><br>★ ${tot}`, () => openLevels(m)));
    });
  }
  function openLevels(m) {
    cur = { mode: m };
    accent(m);
    $('#lvTitle').textContent = MODE_INFO[m].name;
    $('#lvTag').textContent = '';
    $('#lvHint').textContent = 'Termine un niveau pour débloquer le suivant';
    const g = $('#lvGrid'); g.innerHTML = '';
    for (let l = 1; l <= E.LEVELS; l++) {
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
    if (p.mode === M.WORDS) return 'Échange les mots pour que chaque paire reliée s\'associe (thème ou expression), puis touche chaque ● pour valider le lien.' + tail;
    if (p.mode === M.FRAG) return 'Échange les fragments pour que chaque paire reliée forme un vrai mot (dans un sens ou dans l\'autre), puis touche chaque ● pour valider.' + tail;
    const only = p.ops.every(o => o === '+');
    return (only ? 'Chaque case est la somme des deux cases du dessous.' : 'Chaque rangée suit l\'opérateur indiqué à gauche (− = écart positif).') + ' Touche chaque = pour valider un calcul.' + tail;
  }

  function begin(m, p, meta) {
    accent(m);
    const T = E.topo(p.rows);
    cur = Object.assign({ mode: m, p, vals: p.start.slice(), sel: -1, moves: 0, errors: 0, hints: 3, hintsUsed: 0, hist: [], done: false,
      linked: T.edges.map(() => false) }, meta);
    $('#gTitle').textContent = cur.endless ? '∞ ' + cur.step + ' · ' + MODE_INFO[m].short : MODE_INFO[m].short + ' · Niveau ' + cur.level;
    $('#gPar').textContent = '';
    $('#gRule').textContent = rule(p);
    buildBoard();
    show('game');
    requestAnimationFrame(() => { layout(); refresh(); });
    if (cur.endless) toast(MODE_INFO[m].name);
  }
  function startLevel(m, l) {
    const p = E.makePuzzle(m, l);
    if (!p) { toast('Impossible de générer ce niveau'); return; }
    begin(m, p, { level: l });
  }

  // ---------- Endless ----------
  const pickMode = prev => { const o = [1, 2, 3].filter(x => x !== prev); return o[Math.floor(Math.random() * o.length)]; };
  const difficulty = k => Math.min(E.LEVELS, 1 + Math.floor((k - 1) * 1.4));
  function genEndless(m, k) {
    for (let t = 0; t < 6; t++) { const p = E.makePuzzle(m, difficulty(k), 1 + Math.floor(Math.random() * 1e9)); if (p) return p; }
    return E.makePuzzle(m, difficulty(k));
  }
  function startEndless() { run = { step: 1, next: pickMode(0) }; playEndless(); }
  function playEndless() {
    const m = run.next, p = genEndless(m, run.step);
    if (!p) { toast('Impossible de générer le niveau'); goHome(); return; }
    run.next = pickMode(m);
    begin(m, p, { endless: true, step: run.step });
  }

  // ---------- plateau ----------
  function cellText(v) {
    if (typeof v === 'number') return String(v);
    return cur.mode === M.WORDS ? v.charAt(0).toUpperCase() + v.slice(1) : v;
  }

  function buildBoard() {
    const p = cur.p, T = E.topo(p.rows), b = $('#board');
    b.innerHTML = '';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    b.appendChild(svg);
    cur.lines = T.edges.map(() => { const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); svg.appendChild(ln); return ln; });
    cur.opBadges = [];
    if (cur.mode === M.MATH) p.ops.forEach(o => { const d = document.createElement('div'); d.className = 'opb'; d.textContent = o; b.appendChild(d); cur.opBadges.push(d); });
    // un jeton par valeur : il se déplace d'une case à l'autre
    cur.tokens = cur.vals.map((v, i) => {
      const d = document.createElement('button');
      d.className = 'cell' + (p.movable[i] ? '' : ' fixed');
      d.textContent = cellText(v);
      d.dataset.slot = i;
      d.onclick = () => tap(+d.dataset.slot);
      b.appendChild(d);
      return d;
    });
    cur.slotOf = cur.tokens.map((_, i) => i);
    // points de validation : un par lien (mots / fragments) ou un par calcul (mode 3)
    cur.handles = [];
    if (cur.mode === M.MATH) T.triples.forEach((t, k) => cur.handles.push({ edges: [2 * k, 2 * k + 1], a: t.p, b: null }));
    else T.edges.forEach((e, k) => cur.handles.push({ edges: [k], a: e[0], b: e[1] }));
    cur.handles.forEach(h => {
      const el = document.createElement('button');
      el.className = 'lk'; el.setAttribute('aria-label', 'Valider le lien'); el.innerHTML = '<i></i>';
      el.onclick = () => tapLink(h);
      b.appendChild(el); h.el = el;
    });
  }

  let geo = null;
  function layout() {
    if (!cur || !cur.p) return;
    const n = cur.p.rows, wrap = $('#boardWrap');
    if (!wrap.clientWidth || !wrap.clientHeight) return;
    const availW = Math.min(wrap.clientWidth, 540), availH = wrap.clientHeight;
    const left = cur.mode === M.MATH ? 26 : 0, gapX = 8, gapY = n >= 6 ? 22 : 26;
    let cw = Math.floor((availW - left - 4) / n) - gapX + gapX / n;
    cw = Math.max(40, Math.min(cw, 92));
    let ch = Math.max(40, Math.min(Math.round(cw * 0.78), 60));
    const maxH = (availH - 6 - (n - 1) * gapY) / n;
    if (maxH < ch) ch = Math.max(34, Math.floor(maxH));
    const stepX = cw + gapX, stepY = ch + gapY;
    const W = left + n * stepX - gapX, H = (n - 1) * stepY + ch;
    const b = $('#board'); b.style.width = W + 'px'; b.style.height = H + 'px';
    const svg = b.querySelector('svg'); svg.setAttribute('width', W); svg.setAttribute('height', H);
    geo = { cw, ch, stepX, stepY, left, W, H };
    const T = E.topo(n);
    const pos = i => { const c = T.cells[i]; return { x: left + (W - left) / 2 + (c.c - c.r / 2) * stepX - cw / 2, y: c.r * stepY }; };
    geo.pos = pos;
    cur.tokens.forEach((t, k) => {
      const p = pos(cur.slotOf[k]);
      t.style.width = cw + 'px'; t.style.height = ch + 'px';
      t.style.transform = `translate(${p.x}px,${p.y}px)`;
      const len = t.textContent.length;
      let fs = Math.max(10.5, Math.min(cur.mode === M.MATH ? 24 : 19, (cw - 8) / (Math.max(len, 3) * 0.62)));
      t.style.fontSize = fs + 'px';
      while (fs > 8 && t.scrollWidth > t.clientWidth) { fs -= 0.5; t.style.fontSize = fs + 'px'; }
    });
    T.edges.forEach((e, k) => {
      const a = pos(e[0]), c = pos(e[1]), ln = cur.lines[k];
      ln.setAttribute('x1', a.x + cw / 2); ln.setAttribute('y1', a.y + ch / 2);
      ln.setAttribute('x2', c.x + cw / 2); ln.setAttribute('y2', c.y + ch / 2);
    });
    cur.handles.forEach(h => {
      const A = pos(h.a), ax = A.x + cw / 2;
      const x = h.b == null ? ax : (ax + pos(h.b).x + cw / 2) / 2, y = A.y + ch + gapY / 2;
      const w = h.b == null ? 34 : Math.min(34, stepX / 2 - 2);
      h.el.style.width = w + 'px'; h.el.style.height = gapY + 'px';
      h.el.style.transform = `translate(${x - w / 2}px,${y - gapY / 2}px)`;
    });
    cur.opBadges.forEach((d, r) => { d.style.transform = `translate(0px,${r * stepY + ch / 2 - 11}px)`; });
  }
  window.addEventListener('resize', layout);

  const tokenAt = slot => cur.slotOf.indexOf(slot);
  const handleOn = h => h.edges.every(k => cur.linked[k]);

  function refresh() {
    cur.lines.forEach((ln, k) => ln.classList.toggle('good', cur.linked[k]));
    let n = 0;
    cur.handles.forEach(h => {
      const on = handleOn(h); if (on) n++;
      h.el.classList.toggle('on', on);
      h.el.firstChild.textContent = on ? '✓' : (cur.mode === M.MATH ? '=' : '');
    });
    cur.tokens.forEach((t, k) => t.classList.toggle('sel', cur.slotOf[k] === cur.sel));
    $('#gOk').textContent = n + '/' + cur.handles.length;
    $('#gMoves').textContent = cur.moves;
    $('#gErr').textContent = cur.errors;
    $('#hintLeft').textContent = '(' + cur.hints + ')';
    $('#bHint').disabled = cur.hints <= 0 || cur.done;
    $('#bUndo').disabled = !cur.hist.length || cur.done;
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
    // déplacer une case annule les liens validés qui la touchent
    const T = E.topo(cur.p.rows);
    [a, b].forEach(s => T.incident[s].forEach(k => { cur.linked[k] = false; if (cur.mode === M.MATH) cur.linked[k ^ 1] = false; }));
    [ta, tb].forEach(k => { const pp = geo.pos(cur.slotOf[k]); cur.tokens[k].style.transform = `translate(${pp.x}px,${pp.y}px)`; cur.tokens[k].dataset.slot = cur.slotOf[k]; });
    buzz(12);
    refresh();
  }

  function tapLink(h) {
    if (cur.done || handleOn(h)) return;
    const res = E.check(cur.p, cur.vals);
    if (h.edges.every(k => res.edgeOk[k])) {
      h.edges.forEach(k => cur.linked[k] = true);
      buzz(15);
    } else {
      cur.errors++;
      h.el.classList.remove('bad'); void h.el.offsetWidth; h.el.classList.add('bad');
      setTimeout(() => h.el.classList.remove('bad'), 450);
      buzz([25, 40, 25]);
    }
    refresh();
    if (cur.linked.every(Boolean)) win();
  }

  function undo() {
    if (!cur.hist.length || cur.done) return;
    const [a, b] = cur.hist.pop(); cur.moves = Math.max(0, cur.moves - 1);
    doSwap(a, b, false);
  }
  function hint() {
    if (cur.hints <= 0 || cur.done) return;
    const h = E.hint(cur.p, cur.vals);
    if (!h) { toast('Rien à échanger : valide les liens !'); return; }
    cur.hints--; cur.hintsUsed++;
    h.forEach(s => { const t = cur.tokens[tokenAt(s)]; t.classList.remove('hint'); void t.offsetWidth; t.classList.add('hint'); });
    const game = cur;
    setTimeout(() => { if (cur === game && !game.done) { game.hist.push([h[0], h[1]]); game.moves++; doSwap(h[0], h[1], false); } }, 700);
    refresh();
  }
  function resetLevel() {
    if (!cur || !cur.p) return;
    begin(cur.mode, cur.p, cur.endless ? { endless: true, step: cur.step } : { level: cur.level });
  }

  // ---------- victoire ----------
  function win() {
    cur.done = true;
    const p = cur.p, game = cur;
    const pen = Math.max(0, cur.moves - p.par) + cur.errors;
    let s = pen <= 3 ? 3 : pen <= 8 ? 2 : 1;
    if (cur.hintsUsed > 0) s = Math.min(s, 2);
    if (cur.endless) { if (cur.step > save.endlessBest) { save.endlessBest = cur.step; persist(); } }
    else if (s > starsOf(cur.mode, cur.level)) { save.stars[cur.mode][cur.level] = s; persist(); }
    const links = E.describe(p, cur.vals).map(x => `<li>${x}</li>`).join('');
    const detail = `${cur.moves} échange${cur.moves > 1 ? 's' : ''} · ${cur.errors} erreur${cur.errors > 1 ? 's' : ''}${cur.hintsUsed ? ' · ' + cur.hintsUsed + ' indice' + (cur.hintsUsed > 1 ? 's' : '') : ''}`;
    const title = cur.endless ? `Niveau ${cur.step} réussi !` : ['', 'Bien joué !', 'Très bien !', 'Parfait !'][s];
    const sub = cur.endless ? `${detail}<br>Prochain : ${MODE_INFO[run.next].name} · record ${save.endlessBest}` : detail;
    let buttons;
    if (cur.endless) buttons = '<button class="big alt" id="wMenu">Accueil</button><button class="big" id="wNext">Suivant ›</button>';
    else buttons = '<button class="big alt" id="wMenu">Niveaux</button><button class="big alt" id="wRetry">Rejouer</button>' + (cur.level < E.LEVELS ? '<button class="big" id="wNext">Suivant ›</button>' : '');
    setTimeout(() => {
      if (cur !== game) return;
      $('#winBox').innerHTML = `<h3>${title}</h3>
        <div class="stars">${[1, 2, 3].map(i => `<i class="${i <= s ? 'on' : ''}">★</i>`).join('')}</div>
        <p class="sub">${sub}</p>
        <ul class="links">${links}</ul>
        <div class="row">${buttons}</div>`;
      const close = () => $('#sheetWin').classList.remove('on');
      $('#sheetWin').classList.add('on');
      $('#wMenu').onclick = () => { close(); if (game.endless) goHome(); else openLevels(game.mode); };
      if ($('#wRetry')) $('#wRetry').onclick = () => { close(); resetLevel(); };
      if ($('#wNext')) $('#wNext').onclick = () => {
        close();
        if (game.endless) { run.step++; playEndless(); } else startLevel(game.mode, game.level + 1);
      };
      buzz([30, 40, 60]);
    }, 650);
  }

  // ---------- aide ----------
  function openHelp() {
    $('#helpBox').innerHTML = `<h3>Comment jouer</h3>
      <p class="sub">Chaque niveau est une pyramide dont certaines cases sont mélangées.<br>1. Touche deux cases mobiles pour les échanger (les cases 📌 sont fixes).<br>2. Quand une paire te semble juste, touche le point ● entre les deux cases pour valider le lien.<br>Un lien faux = une erreur. Le niveau est gagné quand tous les liens sont validés.</p>
      <h4 style="color:#ff7a6b">Aa · Associations de mots</h4>
      <p>Deux mots reliés doivent aller ensemble (même univers ou expression) : <span class="ex">plage – sable</span><span class="ex">feu – rouge</span></p>
      <h4 style="color:#ffb938">+ · Construction de mots</h4>
      <p>Deux fragments reliés doivent former un mot complet : <span class="ex">DÉ + POSER</span><span class="ex">CON + TENIR</span></p>
      <h4 style="color:#35d0c0">∑ · Calcul mathématique</h4>
      <p>Chaque case vaut l'opération indiquée appliquée aux deux cases du dessous : <span class="ex">3 + 4 = 7</span>. Touche le = sous la case pour valider le calcul.</p>
      <h4 style="color:#a78bfa">∞ · Endless</h4>
      <p>Les 3 modes s'enchaînent automatiquement, un niveau après l'autre, avec une difficulté qui monte. Ton record est sauvegardé.</p>
      <h4>Étoiles</h4>
      <p>Moins d'échanges superflus et d'erreurs = plus d'étoiles (💡 limite à 2★).</p>
      <div class="row"><button class="big" id="hClose" style="--accent:#ffb938">C'est parti</button></div>`;
    $('#sheetHelp').classList.add('on');
    $('#hClose').onclick = () => { $('#sheetHelp').classList.remove('on'); save.seenHelp = true; persist(); };
  }

  // ---------- événements ----------
  $('#btnHelp').onclick = openHelp;
  $('#btnReset').onclick = () => { if (confirm('Effacer toute la progression ?')) { save = fresh(); save.seenHelp = true; persist(); renderHome(); } };
  $('#lvBack').onclick = goHome;
  $('#gBack').onclick = () => { if (cur && cur.endless) goHome(); else openLevels(cur.mode); };
  $('#bUndo').onclick = undo; $('#bHint').onclick = hint; $('#bReset').onclick = resetLevel;
  $('#sheetHelp').addEventListener('click', e => { if (e.target.id === 'sheetHelp') { $('#sheetHelp').classList.remove('on'); save.seenHelp = true; persist(); } });

  renderHome();
  if (!save.seenHelp) setTimeout(openHelp, 400);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
