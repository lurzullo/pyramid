/* Moteur : topologie de la pyramide, génération et validation des 3 modes */
(function (root) {
  const D = root.PYRAMIDE_DATA || require('./data.js');
  const MODES = { WORDS: 1, FRAG: 2, MATH: 3 };
  const LEVELS = 30;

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

  // ---------- topologie ----------
  const topoCache = {};
  function topo(n) {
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

  // ---------- graphes ----------
  function addLink(adj, a, b, label) {
    if (a === b) return;
    if (!adj.has(a)) adj.set(a, new Map());
    if (!adj.has(b)) adj.set(b, new Map());
    if (!adj.get(a).has(b)) { adj.get(a).set(b, label); adj.get(b).set(a, label); }
  }
  let wordGraph = null, fragGraph = null;
  function getWordGraph() {
    if (wordGraph) return wordGraph;
    const adj = new Map();
    D.THEMES.forEach(line => {
      const [name, list] = line.split('|');
      const ws = list.split(',');
      for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) addLink(adj, ws[i], ws[j], name);
    });
    D.PAIRS.forEach(line => {
      const [h, list] = line.split(':');
      list.split(',').forEach(w => addLink(adj, h, w, 'Expression'));
    });
    return (wordGraph = { adj, nodes: [...adj.keys()] });
  }
  function getFragGraph() {
    if (fragGraph) return fragGraph;
    const adj = new Map();
    const words = [...new Set(D.WORDS.split(/\s+/).filter(Boolean))];
    // un fragment trop générique (2 lettres présentes partout) rend le jeu trivial : on les garde mais on les compte
    words.forEach(w => {
      for (let k = 2; k <= w.length - 2; k++) {
        const a = w.slice(0, k), b = w.slice(k);
        if (a.length > 7 || b.length > 7) continue;
        addLink(adj, a, b, a + ' + ' + b + ' = ' + w);
      }
    });
    return (fragGraph = { adj, nodes: [...adj.keys()] });
  }

  // ---------- recherche d'une pyramide valide (mode 1 & 2) ----------
  function solveGrid(n, g, rnd, budget) {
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
      const list = shuffle(cands(i).slice(), rnd);
      for (const x of list) {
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
  const OPS = {
    '+': (a, b) => a + b,
    '−': (a, b) => Math.abs(a - b),
    '×': (a, b) => a * b
  };
  function mathConfig(level, n) {
    let pool, lo, hi;
    if (level <= 8) { pool = ['+']; lo = 1; hi = 9; }
    else if (level <= 16) { pool = ['+', '−']; lo = 1; hi = 12; }
    else { pool = ['+', '−', '×']; lo = 1; hi = 6; }
    return { pool, lo, hi };
  }
  function genMath(n, level, rnd) {
    const T = topo(n), cfg = mathConfig(level, n);
    for (let t = 0; t < 300; t++) {
      const ops = [];
      let mult = 0;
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
      if (new Set(vals).size < Math.ceil(T.total * 0.6)) continue; // assez de valeurs différentes
      return { vals, ops };
    }
    return null;
  }

  // ---------- validation ----------
  function check(puzzle, vals) {
    const T = topo(puzzle.rows);
    const edgeOk = new Array(T.edges.length).fill(false);
    if (puzzle.mode === MODES.MATH) {
      T.triples.forEach((t, k) => {
        const ok = OPS[puzzle.ops[t.row]](vals[t.l], vals[t.r]) === vals[t.p];
        edgeOk[2 * k] = ok; edgeOk[2 * k + 1] = ok;
      });
    } else {
      const adj = puzzle.mode === MODES.WORDS ? getWordGraph().adj : getFragGraph().adj;
      T.edges.forEach((e, k) => { const m = adj.get(vals[e[0]]); edgeOk[k] = !!(m && m.has(vals[e[1]])); });
    }
    const cellOk = T.cells.map(c => T.incident[c.i].every(k => edgeOk[k]));
    return { edgeOk, cellOk, solved: edgeOk.every(Boolean) };
  }
  function describe(puzzle, vals) {
    const T = topo(puzzle.rows), out = [];
    if (puzzle.mode === MODES.MATH) {
      T.triples.forEach(t => out.push(vals[t.l] + ' ' + puzzle.ops[t.row] + ' ' + vals[t.r] + ' = ' + vals[t.p]));
    } else {
      const adj = puzzle.mode === MODES.WORDS ? getWordGraph().adj : getFragGraph().adj;
      T.edges.forEach(e => {
        const lab = adj.get(vals[e[0]]).get(vals[e[1]]);
        out.push(puzzle.mode === MODES.WORDS ? vals[e[0]] + ' ↔ ' + vals[e[1]] + '  ·  ' + lab : lab);
      });
    }
    return out;
  }

  // ---------- niveaux ----------
  function levelRows(mode, level) {
    let rows = level <= 5 ? 3 : level <= 14 ? 4 : level <= 24 ? 5 : 6;
    if (mode === MODES.WORDS) rows = Math.min(rows, 5);
    if (mode === MODES.FRAG) rows = Math.min(rows, root.__MAXROWS_FRAG || 5);
    return rows;
  }
  function invalidRatio(puzzle, sol, rnd) {
    let sum = 0;
    for (let k = 0; k < 8; k++) {
      const v = shuffle(sol.slice(), rnd);
      const ch = check(puzzle, v);
      sum += ch.edgeOk.filter(x => !x).length / ch.edgeOk.length;
    }
    return sum / 8;
  }
  function minSwaps(start, sol, movable) {
    // nombre minimal d'échanges pour passer de start à sol (valeurs uniques ou appariement glouton)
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

  function makePuzzle(mode, level, seed) {
    const rnd = mulberry32(mode * 100003 + level * 7919 + 12345 + (seed || 0) * 104729);
    const rows = levelRows(mode, level);
    const T = topo(rows);
    const frac = 0.42 + 0.4 * (level / LEVELS);
    const m = Math.min(T.total, Math.max(3, Math.round(T.total * frac)));
    for (let attempt = 0; attempt < 400; attempt++) {
      let sol, ops = null;
      if (mode === MODES.MATH) {
        const g = genMath(rows, level, rnd); if (!g) continue;
        sol = g.vals; ops = g.ops;
      } else {
        sol = solveGrid(rows, mode === MODES.WORDS ? getWordGraph() : getFragGraph(), rnd, 4000);
        if (!sol) continue;
      }
      const puzzle = { mode, level, rows, total: T.total, solution: sol, ops };
      if (mode !== MODES.MATH && invalidRatio(puzzle, sol, rnd) < 0.45) continue;
      // cases mobiles et mélange
      const order = shuffle([...Array(T.total).keys()], rnd);
      const movable = new Array(T.total).fill(false);
      order.slice(0, m).forEach(i => movable[i] = true);
      const mi = order.slice(0, m);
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
      puzzle.par = Math.max(1, minSwaps(start, sol, movable));
      return puzzle;
    }
    return null;
  }

  function hint(puzzle, cur) {
    // renvoie [i, j] : un échange qui rapproche de la solution de départ
    const sol = puzzle.solution;
    for (let i = 0; i < cur.length; i++) {
      if (!puzzle.movable[i] || cur[i] === sol[i]) continue;
      for (let j = 0; j < cur.length; j++) {
        if (j !== i && puzzle.movable[j] && cur[j] === sol[i] && cur[j] !== sol[j]) return [i, j];
      }
      for (let j = 0; j < cur.length; j++) {
        if (j !== i && puzzle.movable[j] && cur[j] === sol[i]) return [i, j];
      }
    }
    return null;
  }

  const api = { MODES, LEVELS, topo, makePuzzle, check, describe, hint, levelRows, OPS, getWordGraph, getFragGraph, mulberry32 };
  root.PYRAMIDE = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
