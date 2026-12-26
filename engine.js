/* Moteur : topologies (pyramide / arbre), génération et validation des 3 modes */
(function (root) {
  const D = root.PYRAMIDE_DATA || require('./data.js');
  const MX = root.PYRAMIDE_MATH || require('./mathlevels.js');
  const MODES = { WORDS: 1, FRAG: 2, MATH: 3 };
  const LEVELS = 30;
  let LANG = 'fr';
  function setLang(l) { LANG = l === 'en' ? 'en' : 'fr'; }

  // ---------- utilitaires ----------
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  const idx = (r, c) => r * (r + 1) / 2 + c;

  // ---------- topologies ----------
  const topoCache = {};
  function topo(n) { // pyramide : chaque case touche les deux cases du dessous (modes 2 et 3)
    if (topoCache[n]) return topoCache[n];
    const cells = [], edges = [], triples = [];
    for (let r = 0; r < n; r++) for (let c = 0; c <= r; c++) cells.push({ r, c, i: idx(r, c) });
    for (let r = 0; r < n - 1; r++) for (let c = 0; c <= r; c++) {
      const p = idx(r, c), l = idx(r + 1, c), q = idx(r + 1, c + 1);
      edges.push([p, l], [p, q]);
      triples.push({ p, l, r: q, row: r });
    }
    const incident = cells.map(() => []);
    edges.forEach((e, k) => { incident[e[0]].push(k); incident[e[1]].push(k); });
    return (topoCache[n] = { n, cells, edges, triples, incident, total: cells.length });
  }
  function treeTopo(n) { // arbre binaire : chaque case a deux enfants distincts (mode 1)
    const key = 't' + n;
    if (topoCache[key]) return topoCache[key];
    const total = (1 << n) - 1, cells = [], edges = [];
    for (let i = 0; i < total; i++) { const r = 31 - Math.clz32(i + 1); cells.push({ r, c: i - ((1 << r) - 1), i }); }
    for (let i = 0; i < (1 << (n - 1)) - 1; i++) edges.push([i, 2 * i + 1], [i, 2 * i + 2]);
    const incident = cells.map(() => []);
    edges.forEach((e, k) => { incident[e[0]].push(k); incident[e[1]].push(k); });
    return (topoCache[key] = { n, cells, edges, triples: [], incident, total, tree: true });
  }
  const topoOf = p => p.mode === MODES.WORDS ? treeTopo(p.rows) : topo(p.rows);

  // ---------- graphes ----------
  const treeCache = {};
  function getTree(lang) { // succ : mot -> ensemble des mots qui peuvent le suivre
    if (treeCache[lang]) return treeCache[lang];
    const succ = new Map();
    String((root.TREE_DATA && root.TREE_DATA[lang]) || '').split('\n').forEach(line => {
      line = line.trim(); if (!line) return;
      const [a, list] = line.split('>');
      if (a.length > 8) return;
      const s = succ.get(a) || new Set();
      list.split(',').forEach(w => { w = w.trim(); if (w && w.length <= 8 && w !== a) s.add(w); });
      if (s.size) succ.set(a, s);
    });
    // canRoot[k] : mots capables de racine d'un arbre à k rangées (en ignorant l'unicité)
    const canRoot = [null, null];
    for (let k = 2; k <= 4; k++) {
      const set = new Set();
      succ.forEach((s, w) => {
        let n = 0;
        s.forEach(x => { if (k === 2 || canRoot[k - 1].has(x)) n++; });
        if (n >= 2) set.add(w);
      });
      canRoot[k] = set;
    }
    return (treeCache[lang] = { succ, canRoot, nodes: [...succ.keys()] });
  }

  let fragGraph = null;
  function addLink(adj, a, b, label) {
    if (a === b) return;
    if (!adj.has(a)) adj.set(a, new Map());
    if (!adj.has(b)) adj.set(b, new Map());
    if (!adj.get(a).has(b)) { adj.get(a).set(b, label); adj.get(b).set(a, label); }
  }
  function getFragGraph() {
    if (fragGraph) return fragGraph;
    const adj = new Map();
    const words = [...new Set(D.WORDS.split(/\s+/).filter(Boolean))];
    words.forEach(w => {
      for (let k = 2; k <= w.length - 2; k++) {
        const a = w.slice(0, k), b = w.slice(k);
        if (a.length > 7 || b.length > 7) continue;
        addLink(adj, a, b, a + ' + ' + b + ' = ' + w);
      }
    });
    return (fragGraph = { adj, nodes: [...adj.keys()] });
  }

  // ---------- recherche d'une grille valide ----------
  function solveTree(n, g, rnd, budget) {
    const T = treeTopo(n), vals = new Array(T.total), used = new Set();
    let steps = 0;
    function cands(i) {
      const k = n - T.cells[i].r;
      const list = i === 0 ? g.nodes : [...g.succ.get(vals[(i - 1) >> 1]) || []];
      return list.filter(x => !used.has(x) && (k <= 1 || g.canRoot[k].has(x)));
    }
    function dfs(i) {
      if (i === T.total) return true;
      if (++steps > budget) return false;
      for (const x of shuffle(cands(i), rnd)) {
        vals[i] = x; used.add(x);
        if (dfs(i + 1)) return true;
        used.delete(x);
        if (steps > budget) return false;
      }
      return false;
    }
    return dfs(0) ? vals : null;
  }
  function solveGrid(n, g, rnd, budget) { // pyramide à fragments
    const T = topo(n), vals = new Array(T.total), used = new Set();
    let steps = 0;
    function cands(i) {
      const r = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2), c = i - idx(r, 0);
      if (r === 0) return g.nodes.filter(x => g.adj.get(x).size >= 4);
      const ps = [];
      if (c > 0) ps.push(vals[idx(r - 1, c - 1)]);
      if (c < r) ps.push(vals[idx(r - 1, c)]);
      let list = [...g.adj.get(ps[0]).keys()];
      if (ps.length === 2) { const m = g.adj.get(ps[1]); list = list.filter(x => m.has(x)); }
      return list.filter(x => !used.has(x));
    }
    function dfs(i) {
      if (i === T.total) return true;
      if (++steps > budget) return false;
      for (const x of shuffle(cands(i).slice(), rnd)) {
        vals[i] = x; used.add(x);
        if (dfs(i + 1)) return true;
        used.delete(x);
        if (steps > budget) return false;
      }
      return false;
    }
    return dfs(0) ? vals : null;
  }

  // ---------- mode 3 ----------
  const OPS = MX.OPS;
  function mathConfig(level) {
    if (level <= 8) return { pool: ['+'], lo: 1, hi: 9 };
    if (level <= 16) return { pool: ['+', '−'], lo: 1, hi: 12 };
    if (level <= 30) return { pool: ['+', '−', '×'], lo: 1, hi: 6 };
    return null; // niveaux 31+ : voir mathlevels.js
  }
  function genMath(n, level, rnd) {
    if (level > LEVELS) return MX.genAdvanced(n, level, rnd);
    const T = topo(n), cfg = mathConfig(level);
    for (let t = 0; t < 300; t++) {
      const ops = []; let mult = 0;
      for (let r = 0; r < n - 1; r++) {
        let o = cfg.pool[Math.floor(rnd() * cfg.pool.length)];
        if (o === '×') { if (mult >= 1) o = '+'; else mult++; }
        ops.push(o);
      }
      const vals = new Array(T.total);
      for (let c = 0; c < n; c++) vals[idx(n - 1, c)] = cfg.lo + Math.floor(rnd() * (cfg.hi - cfg.lo + 1));
      let ok = true;
      for (let r = n - 2; r >= 0 && ok; r--) for (let c = 0; c <= r; c++) {
        const v = OPS[ops[r]](vals[idx(r + 1, c)], vals[idx(r + 1, c + 1)]);
        if (v < 1 || v > 999) { ok = false; break; }
        vals[idx(r, c)] = v;
      }
      if (!ok) continue;
      if (new Set(vals).size < Math.ceil(T.total * 0.6)) continue;
      return { vals, ops };
    }
    return null;
  }

  // ---------- validation ----------
  function check(puzzle, vals) {
    const T = topoOf(puzzle);
    const edgeOk = new Array(T.edges.length).fill(false);
    if (puzzle.mode === MODES.MATH) {
      T.triples.forEach((t, k) => {
        const ok = OPS[puzzle.ops[t.row]](vals[t.l], vals[t.r]) === vals[t.p];
        edgeOk[2 * k] = ok; edgeOk[2 * k + 1] = ok;
      });
    } else if (puzzle.mode === MODES.WORDS) {
      const g = getTree(puzzle.lang);
      T.edges.forEach((e, k) => { const s = g.succ.get(vals[e[0]]); edgeOk[k] = !!(s && s.has(vals[e[1]])); });
    } else {
      const adj = getFragGraph().adj;
      T.edges.forEach((e, k) => { const m = adj.get(vals[e[0]]); edgeOk[k] = !!(m && m.has(vals[e[1]])); });
    }
    const cellOk = T.cells.map(c => T.incident[c.i].every(k => edgeOk[k]));
    return { edgeOk, cellOk, solved: edgeOk.every(Boolean) };
  }
  function describe(puzzle, vals) {
    const T = topoOf(puzzle), out = [];
    if (puzzle.mode === MODES.MATH) T.triples.forEach(t => out.push(vals[t.l] + ' ' + puzzle.ops[t.row] + ' ' + vals[t.r] + ' = ' + vals[t.p]));
    else if (puzzle.mode === MODES.WORDS) T.edges.forEach(e => out.push(vals[e[0]] + ' ' + vals[e[1]]));
    else { const adj = getFragGraph().adj; T.edges.forEach(e => out.push(adj.get(vals[e[0]]).get(vals[e[1]]))); }
    return out;
  }

  // ---------- niveaux ----------
  function levelRows(mode, level) {
    if (mode === MODES.WORDS) return level <= 10 ? 3 : 4;
    if (mode === MODES.MATH && level > LEVELS) return MX.profile(level).rows;
    let rows = level <= 5 ? 3 : level <= 14 ? 4 : level <= 24 ? 5 : 6;
    if (mode === MODES.FRAG) rows = Math.min(rows, root.__MAXROWS_FRAG || 5);
    return rows;
  }
  const triesFor = puzzle => puzzle.rows; // essais max avant l'affichage de la solution

  function invalidRatio(puzzle, sol, rnd) {
    let sum = 0;
    for (let k = 0; k < 8; k++) {
      const ch = check(puzzle, shuffle(sol.slice(), rnd));
      sum += ch.edgeOk.filter(x => !x).length / ch.edgeOk.length;
    }
    return sum / 8;
  }
  function minSwaps(start, sol) {
    const pos = new Map();
    sol.forEach((v, i) => { if (!pos.has(v)) pos.set(v, []); pos.get(v).push(i); });
    const target = new Array(start.length).fill(-1), taken = new Set();
    start.forEach((v, i) => { if (v === sol[i]) { target[i] = i; taken.add(i); } });
    start.forEach((v, i) => {
      if (target[i] !== -1) return;
      const j = pos.get(v).find(p => !taken.has(p));
      target[i] = j; taken.add(j);
    });
    const seen = new Array(start.length).fill(false);
    let swaps = 0;
    for (let i = 0; i < start.length; i++) {
      if (seen[i] || target[i] === i) continue;
      let len = 0, j = i;
      while (!seen[j]) { seen[j] = true; j = target[j]; len++; }
      swaps += len - 1;
    }
    return swaps;
  }

  function build(mode, level, seed, rows) {
    const rnd = mulberry32(mode * 100003 + level * 7919 + 12345 + (seed || 0) * 104729 + rows * 17 + (mode === MODES.WORDS && LANG === 'en' ? 555 : 0));
    const T = mode === MODES.WORDS ? treeTopo(rows) : topo(rows);
    const frac = Math.min(0.95, 0.42 + 0.4 * Math.min(1, level / LEVELS) + (mode === MODES.MATH && level > LEVELS ? Math.min(0.13, (level - LEVELS) / 2000) : 0));
    const m = Math.min(T.total, Math.max(3, Math.round(T.total * frac)));
    for (let attempt = 0; attempt < 250; attempt++) {
      let sol, ops = null;
      if (mode === MODES.MATH) {
        const g = genMath(rows, level, rnd); if (!g) continue;
        sol = g.vals; ops = g.ops;
      } else if (mode === MODES.WORDS) {
        sol = solveTree(rows, getTree(LANG), rnd, 3000);
      } else {
        sol = solveGrid(rows, getFragGraph(), rnd, 4000);
      }
      if (!sol) continue;
      const puzzle = { mode, level, rows, total: T.total, solution: sol, ops, lang: LANG };
      if (mode !== MODES.MATH && invalidRatio(puzzle, sol, rnd) < 0.45) continue;
      const order = shuffle([...Array(T.total).keys()], rnd);
      const movable = new Array(T.total).fill(false);
      const mi = order.slice(0, m);
      mi.forEach(i => movable[i] = true);
      let start = null;
      for (let t = 0; t < 60; t++) {
        const vals = shuffle(mi.map(i => sol[i]), rnd);
        const s = sol.slice();
        mi.forEach((i, k) => s[i] = vals[k]);
        const diff = mi.filter(i => s[i] !== sol[i]).length;
        if (diff >= Math.min(m, 3) && !check(puzzle, s).solved) { start = s; break; }
      }
      if (!start) continue;
      puzzle.start = start; puzzle.movable = movable;
      if (mode === MODES.MATH && level > LEVELS) { const lf = MX.labelsFor(start, level, rnd); puzzle.labels = lf.labels; puzzle.legend = MX.legend(ops, lf.forms); }
      puzzle.par = Math.max(1, minSwaps(start, sol));
      puzzle.tries = triesFor(puzzle);
      return puzzle;
    }
    return null;
  }
  function makePuzzle(mode, level, seed) {
    const first = levelRows(mode, level), list = [first];
    if (mode === MODES.WORDS) for (let r = first - 1; r >= 3; r--) list.push(r); // repli si la langue ne permet pas
    for (const rows of list) { const p = build(mode, level, seed, rows); if (p) return p; }
    return null;
  }

  function hint(puzzle, cur) {
    const sol = puzzle.solution;
    for (let i = 0; i < cur.length; i++) {
      if (!puzzle.movable[i] || cur[i] === sol[i]) continue;
      for (let j = 0; j < cur.length; j++) if (j !== i && puzzle.movable[j] && cur[j] === sol[i] && cur[j] !== sol[j]) return [i, j];
      for (let j = 0; j < cur.length; j++) if (j !== i && puzzle.movable[j] && cur[j] === sol[i]) return [i, j];
    }
    return null;
  }

  // identité d'un niveau = sa pyramide solution (valeurs + opérateurs) : le mélange ne compte pas
  function signature(p) { return p.mode + (p.mode === MODES.WORDS ? p.lang : '') + '|' + (p.ops ? p.ops.join('') : '') + '|' + p.solution.join(','); }
  const normalCache = {};
  function normalSigs(mode) { // signatures des 30 niveaux normaux d'un mode
    const key = mode + (mode === MODES.WORDS ? LANG : '');
    if (!normalCache[key]) {
      const s = new Set();
      for (let l = 1; l <= LEVELS; l++) { const p = makePuzzle(mode, l); if (p) s.add(signature(p)); }
      normalCache[key] = s;
    }
    return normalCache[key];
  }

  const api = { signature, normalSigs, MODES, LEVELS, MATH_LEVELS: MX.MATH_LEVELS, topo, treeTopo, topoOf, makePuzzle, check, describe, hint, levelRows, triesFor, setLang, getLang: () => LANG, getTree, OPS };
  root.PYRAMIDE = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
