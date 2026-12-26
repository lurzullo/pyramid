/* Mode 3 avancé : niveaux 31 à 1000 (opérateurs variés + cases « déguisées » : puissances, racines, factorielles, matrices…) */
(function (root) {
  const MATH_LEVELS = 1000;
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const lcm = (a, b) => a / gcd(a, b) * b;

  // Opérateurs binaires (le 1er = case de gauche, le 2e = case de droite)
  const OPS = {
    '+': (a, b) => a + b,
    '−': (a, b) => Math.abs(a - b),
    '×': (a, b) => a * b,
    '÷': (a, b) => { const h = Math.max(a, b), l = Math.min(a, b); return h % l === 0 ? h / l : NaN; }, // grand ÷ petit (exact)
    '^': (a, b) => Math.pow(a, b),                                                                       // gauche puissance droite
    '%': (a, b) => { const h = Math.max(a, b), l = Math.min(a, b); return h % l; },                      // reste du grand par le petit
    '∧': (a, b) => gcd(a, b),                                                                            // PGCD
    '∨': (a, b) => lcm(a, b)                                                                             // PPCM
  };
  const OP_HELP = {
    '−': '− = écart positif', '÷': '÷ = grand ÷ petit', '^': '^ = gauche puissance droite',
    '%': '% = reste du grand par le petit', '∧': '∧ = PGCD', '∨': '∨ = PPCM'
  };
  const OP_FROM = [['+', 1], ['−', 9], ['×', 17], ['÷', 61], ['^', 121], ['%', 301], ['∧', 351], ['∨', 401]];
  const FORM_FROM = { arith: 61, pow: 121, root: 201, fact: 301, gcd: 401, binom: 451, mod: 521, log: 551, det: 651, dot: 701 };
  const FORM_HELP = {
    arith: null,
    pow: 'a² a³ aⁿ = puissances',
    root: '√ = racine carrée, ∛ = racine cubique',
    fact: 'n! = 1×2×…×n',
    gcd: 'pgcd / ppcm',
    binom: 'C(n,k) = k parmi n',
    mod: 'a mod b = reste de a ÷ b',
    log: 'logₐ(x) = logarithme de base a',
    det: '|a b ; c d| = ad − bc (déterminant)',
    dot: '(a b)·(c d) = ac + bd'
  };

  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUB = '₀₁₂₃₄₅₆₇₈₉';
  const conv = (n, t) => String(n).split('').map(d => t[+d]).join('');
  const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
  const CAPMAX = 99999;

  function profile(level) {
    const ops = OP_FROM.filter(o => level >= o[1]).map(o => o[0]);
    const forms = Object.keys(FORM_FROM).filter(f => level >= FORM_FROM[f]);
    const rows = level >= 800 ? 7 : 6;
    return {
      ops, forms, rows,
      newest: ops.slice(-3),
      lo: 1,
      hi: level <= 60 ? 9 + Math.floor((level - 30) / 3) : Math.min(50, 12 + Math.floor(level / 25)),
      cap: level <= 60 ? 999 : level <= 400 ? 9999 : CAPMAX,
      heavy: level <= 120 ? 1 : level <= 300 ? 2 : rows - 3,   // nombre max de rangées × ou ∨
      shrink: 2,                                                  // nombre max de rangées % ou ∧
      pLabel: level < 61 ? 0 : Math.min(0.92, 0.15 + (level - 61) * 0.001)
    };
  }

  // ---------- génération de la pyramide ----------
  function divisorsOf(x) { const d = []; for (let k = 2; k * k <= x; k++) if (x % k === 0) { d.push(k); if (k * k !== x) d.push(x / k); } return d; }
  function genAdvanced(n, level, rnd) {
    const P = profile(level), T = n * (n + 1) / 2, idx = (r, c) => r * (r + 1) / 2 + c;
    const upper = P.ops.filter(o => o !== '÷' && o !== '^');
    const upperNew = P.newest.filter(o => o !== '÷' && o !== '^');
    for (let t = 0; t < 4000; t++) {
      const ops = []; let heavy = 0, shrink = 0;
      for (let r = 0; r < n - 1; r++) {
        let o;
        if (r === n - 2) o = rnd() < 0.5 ? pick(rnd, P.newest) : pick(rnd, P.ops);
        else o = rnd() < 0.4 && upperNew.length ? pick(rnd, upperNew) : pick(rnd, upper);
        if (o === '×' || o === '∨') { if (heavy >= P.heavy) o = rnd() < 0.5 ? '+' : '−'; else heavy++; }
        if (o === '%' || o === '∧') { if (shrink >= P.shrink) o = '+'; else shrink++; }
        ops.push(o);
      }
      const bottom = ops[n - 2], vals = new Array(T);
      if (bottom === '÷') { // chaîne de multiples / diviseurs pour que chaque division tombe juste
        let x = ri(rnd, 2, P.hi); const seq = [x];
        for (let i = 1; i < n; i++) {
          const ds = divisorsOf(x).filter(d => d <= 9), prev = x;
          if (ds.length && rnd() < 0.5) x = prev / pick(rnd, ds);
          else { const k = ri(rnd, 2, 4); x = prev * k > P.hi * 6 ? prev : prev * k; if (x === prev && ds.length) x = prev / pick(rnd, ds); }
          seq.push(x);
        }
        seq.forEach((v, c) => vals[idx(n - 1, c)] = v);
      } else {
        const lo = bottom === '^' ? 2 : P.lo, hi = bottom === '^' ? (P.cap <= 9999 ? 5 : 6) : P.hi;
        for (let c = 0; c < n; c++) vals[idx(n - 1, c)] = ri(rnd, lo, hi);
      }
      let ok = true;
      for (let r = n - 2; r >= 0 && ok; r--) for (let c = 0; c <= r; c++) {
        const v = OPS[ops[r]](vals[idx(r + 1, c)], vals[idx(r + 1, c + 1)]);
        if (!Number.isInteger(v) || v < 1 || v > P.cap) { ok = false; break; }
        vals[idx(r, c)] = v;
      }
      if (!ok) continue;
      if (new Set(vals).size < Math.ceil(T * 0.55)) continue;
      return { vals, ops };
    }
    return null;
  }

  // ---------- cases « déguisées » : expression dont la valeur est le nombre de la case ----------
  const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
  let binomMap = null;
  function binoms() {
    if (binomMap) return binomMap;
    binomMap = new Map();
    for (let n = 4; n <= 18; n++) {
      let c = 1;
      for (let k = 1; k <= n / 2; k++) { c = c * (n - k + 1) / k; if (k >= 2 && c <= CAPMAX) { if (!binomMap.has(c)) binomMap.set(c, []); binomMap.get(c).push([n, k]); } }
    }
    return binomMap;
  }
  const FORMS = {
    arith(v, rnd) {
      const o = [];
      for (let a = 2; a * a <= v; a++) if (v % a === 0) o.push(a + '×' + v / a);
      if (v >= 2) { const a = ri(rnd, 1, v - 1); o.push(a + '+' + (v - a)); }
      const b = ri(rnd, 1, 30); o.push((v + b) + '−' + b);
      const d = ri(rnd, 2, 9); if (v * d <= CAPMAX) o.push(v * d + '÷' + d);
      return pick(rnd, o);
    },
    pow(v, rnd) {
      const o = [];
      for (let e = 2; e <= 16; e++) { const b = Math.round(Math.pow(v, 1 / e)); for (let x = b - 1; x <= b + 1; x++) if (x >= 2 && Math.pow(x, e) === v) o.push(x + conv(e, SUP)); }
      [2, 3].forEach(e => {
        const a = Math.ceil(Math.pow(v, 1 / e));
        for (let x = Math.max(2, a - 2); x <= a + 2; x++) { const d = Math.pow(x, e) - v; if (d > 0 && d <= 25) o.push(x + conv(e, SUP) + '−' + d); else if (d < 0 && -d <= 25) o.push(x + conv(e, SUP) + '+' + (-d)); }
      });
      return o.length ? pick(rnd, o) : null;
    },
    root(v, rnd) {
      const o = [];
      if (v >= 2 && v * v <= CAPMAX) o.push('√' + v * v);
      if (v >= 2 && v <= 46) o.push('∛' + v * v * v);
      return o.length ? pick(rnd, o) : null;
    },
    fact(v, rnd) {
      const o = [];
      for (let n = 3; n <= 8; n++) {
        const d = v - FACT[n];
        if (d === 0) o.push(n + '!');
        else if (Math.abs(d) <= 30) o.push(n + '!' + (d > 0 ? '+' : '−') + Math.abs(d));
        if (FACT[n] % v === 0 && FACT[n] !== v && FACT[n] / v <= 60) o.push(n + '!÷' + FACT[n] / v);
      }
      return o.length ? pick(rnd, o) : null;
    },
    gcd(v, rnd) {
      const o = [];
      for (let t = 0; t < 20; t++) {
        const x = ri(rnd, 1, 9), y = ri(rnd, 1, 9);
        if (x !== y && gcd(x, y) === 1 && v * x <= CAPMAX && v * y <= CAPMAX) { o.push('pgcd\n(' + v * x + ', ' + v * y + ')'); break; }
      }
      const ds = divisorsOf(v);
      for (let t = 0; t < 30 && ds.length > 1; t++) {
        const a = pick(rnd, ds), b = pick(rnd, ds);
        if (a !== b && lcm(a, b) === v) { o.push('ppcm\n(' + a + ', ' + b + ')'); break; }
      }
      return o.length ? pick(rnd, o) : null;
    },
    binom(v, rnd) { const l = binoms().get(v); if (!l) return null; const p = pick(rnd, l); return 'C(' + p[0] + ',' + p[1] + ')'; },
    mod(v, rnd) {
      const b = v + ri(rnd, 1, 12), a = v + b * ri(rnd, 1, 9);
      return a <= CAPMAX ? a + ' mod ' + b : null;
    },
    log(v, rnd) {
      if (v < 2 || v > 16) return null;
      const o = [];
      [2, 3, 5, 10].forEach(b => { const x = Math.pow(b, v); if (x <= CAPMAX) o.push('log' + conv(b, SUB) + '(' + x + ')'); });
      return o.length ? pick(rnd, o) : null;
    },
    det(v, rnd) {
      if (v > 80) return null;
      for (let t = 0; t < 80; t++) {
        const a = ri(rnd, 1, 9), b = ri(rnd, 1, 9), c = ri(rnd, 1, 9), d = (v + b * c) / a;
        if (Number.isInteger(d) && d >= 1 && d <= 9) return '|' + a + ' ' + b + '|\n|' + c + ' ' + d + '|';
      }
      return null;
    },
    dot(v, rnd) {
      if (v > 162) return null;
      for (let t = 0; t < 80; t++) {
        const a = ri(rnd, 1, 9), b = ri(rnd, 1, 9), c = ri(rnd, 1, 9), d = (v - a * c) / b;
        if (Number.isInteger(d) && d >= 1 && d <= 9) return '(' + a + ' ' + b + ')·\n(' + c + ' ' + d + ')';
      }
      return null;
    }
  };
  function labelOf(v, rnd, P) {
    if (!P.forms.length || rnd() >= P.pLabel) return { text: String(v), form: null };
    const order = P.forms.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    // les formes les plus récentes sont tentées en premier une fois sur trois
    if (rnd() < 0.33) order.sort((a, b) => FORM_FROM[b] - FORM_FROM[a]);
    for (const f of order) { const s = FORMS[f](v, rnd); if (s) return { text: s, form: f }; }
    return { text: String(v), form: null };
  }
  function labelsFor(values, level, rnd) {
    const P = profile(level), forms = new Set();
    const labels = values.map(v => { const l = labelOf(v, rnd, P); if (l.form) forms.add(l.form); return l.text; });
    return { labels, forms: [...forms] };
  }
  function legend(ops, forms) {
    const out = [];
    [...new Set(ops)].forEach(o => OP_HELP[o] && out.push(OP_HELP[o]));
    forms.forEach(f => FORM_HELP[f] && out.push(FORM_HELP[f]));
    return out.join(' · ');
  }

  const api = { MATH_LEVELS, OPS, profile, genAdvanced, labelsFor, legend };
  root.PYRAMIDE_MATH = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
