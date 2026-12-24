/* Electronics 101: LC ladder filters and impedance matching. SI units. */
(function (g) {
  "use strict";
  const TP = 2 * Math.PI;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const inv = a => { const d = a[0] * a[0] + a[1] * a[1] || 1e-300; return [a[0] / d, -a[1] / d]; }, div = (a, b) => mul(a, inv(b)), abs = a => Math.hypot(a[0], a[1]), arg = a => Math.atan2(a[1], a[0]);

  /* ------------------------------------------------------------- prototypes */
  // maximally flat delay, normalised to unit delay (Pozar, table 8.5)
  const BESSEL = { 1: [2], 2: [1.5774, 0.4226], 3: [1.2550, 0.5528, 0.1922], 4: [1.0598, 0.5116, 0.3181, 0.1104], 5: [0.9303, 0.4577, 0.3312, 0.2090, 0.0718], 6: [0.8377, 0.4116, 0.3158, 0.2364, 0.1480, 0.0505], 7: [0.7677, 0.3744, 0.2944, 0.2378, 0.1778, 0.1104, 0.0375], 8: [0.7125, 0.3446, 0.2735, 0.2297, 0.1867, 0.1387, 0.0855, 0.0289], 9: [0.6678, 0.3203, 0.2547, 0.2184, 0.1859, 0.1506, 0.1111, 0.0682, 0.0230], 10: [0.6305, 0.3002, 0.2384, 0.2066, 0.1808, 0.1539, 0.1240, 0.0911, 0.0557, 0.0187] };
  function protoS21(gs, w) { // |S21|^2 in dB for the low-pass prototype
    const el = gs.slice(1, -1).map((v, i) => ({ s: i % 2 === 0, x: v }));
    let a = 1, b = 0, c = 0, d = 1; el.forEach(e => { if (e.s) { b += a * w * e.x; d -= c * w * e.x; } else { a -= b * w * e.x; c += d * w * e.x; } });
    const rl = gs[gs.length - 1]; return 10 * Math.log10(4 * rl / ((a * rl + d) ** 2 + (b + c * rl) ** 2));
  }
  function proto(kind, N, ripple, edge3) {
    let v = [], gl = 1;
    if (kind === "butterworth") for (let k = 1; k <= N; k++) v.push(2 * Math.sin((2 * k - 1) * Math.PI / (2 * N)));
    else if (kind === "bessel") v = BESSEL[N].slice();
    else {
      const eps = Math.sqrt(10 ** (ripple / 10) - 1), gm = Math.sinh(Math.asinh(1 / eps) / N), a = k => Math.sin((2 * k - 1) * Math.PI / (2 * N)), b = k => gm * gm + Math.sin(k * Math.PI / N) ** 2;
      v.push(2 * a(1) / gm); for (let k = 2; k <= N; k++) v.push(4 * a(k - 1) * a(k) / (b(k - 1) * v[k - 2]));
      if (N % 2 === 0) { const be = Math.log(1 / Math.tanh(ripple / 17.37)); gl = 1 / Math.tanh(be / 4) ** 2; }
    }
    const gs = [1, ...v, gl];
    if (kind === "bessel" || (kind === "chebyshev" && edge3)) { // move the -3 dB point to w = 1
      const pk = kind === "bessel" ? protoS21(gs, 1e-6) : 0; let lo = 0.05, hi = 50;
      for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (protoS21(gs, m) > pk - 3.0103) lo = m; else hi = m; }
      for (let k = 1; k <= N; k++) gs[k] *= lo;
    }
    return gs;
  }
  /* type LP|HP|BP|BS ; first 'series'|'shunt' ; returns {el:[{pos, L?, C?, join}], rl} */
  function design(p) {
    const gs = proto(p.kind, p.N, p.ripple, p.edge3), w0 = TP * p.f0, bw = TP * p.bw, R = p.r0, el = [];
    for (let k = 1; k <= p.N; k++) {
      const ser = (k % 2 === 1) === (p.first === "series"), x = gs[k], e = { pos: ser ? "series" : "shunt", g: x };
      if (p.type === "LP") { if (ser) e.L = x * R / w0; else e.C = x / (R * w0); }
      else if (p.type === "HP") { if (ser) e.C = 1 / (x * R * w0); else e.L = R / (x * w0); }
      else if (p.type === "BP") { if (ser) { e.L = x * R / bw; e.C = bw / (x * R * w0 * w0); e.join = "s"; } else { e.C = x / (R * bw); e.L = R * bw / (x * w0 * w0); e.join = "p"; } }
      else { if (ser) { e.L = x * R * bw / (w0 * w0); e.C = 1 / (x * R * bw); e.join = "p"; } else { e.C = x * bw / (R * w0 * w0); e.L = R / (x * bw); e.join = "s"; } }
      el.push(e);
    }
    const gl = gs[p.N + 1];
    return { el, gs, rs: R, rl: p.first === "series" ? R * gl : R / gl };
  }
  function branch(e, w, ql, qc) { // impedance of one ladder branch
    const zl = e.L != null ? [ql ? w * e.L / ql : 0, w * e.L] : null, zc = e.C != null ? inv([qc ? w * e.C / qc : 0, w * e.C]) : null;
    if (zl && zc) return e.join === "s" ? add(zl, zc) : inv(add(inv(zl), inv(zc)));
    return zl || zc;
  }
  function sparam(d, f, ql, qc) {
    const w = TP * f; let A = [1, 0], B = [0, 0], C = [0, 0], D = [1, 0];
    for (const e of d.el) {
      const z = branch(e, w, ql, qc);
      if (e.pos === "series") { B = add(B, mul(A, z)); D = add(D, mul(C, z)); }
      else { const y = inv(z); A = add(A, mul(B, y)); C = add(C, mul(D, y)); }
    }
    const rs = d.rs, rl = d.rl, k = (a, s) => [a[0] * s, a[1] * s];
    const den = add(add(k(A, rl), B), add(k(C, rs * rl), k(D, rs)));
    const n11 = add(add(k(A, rl), B), k(add(k(C, rs * rl), k(D, rs)), -1)), n22 = add(add(k(A, -rl), B), add(k(C, -rs * rl), k(D, rs)));
    return { s21: div([2 * Math.sqrt(rs * rl), 0], den), s11: div(n11, den), s22: div(n22, den) };
  }
  function sweep(d, fs, ql, qc) {
    const o = { f: fs, s21: [], s11: [], ph: [], gd: [], raw: [] }; let last = 0;
    fs.forEach((f, i) => {
      const s = sparam(d, f, ql, qc); o.raw.push(s);
      o.s21.push(20 * Math.log10(Math.max(abs(s.s21), 1e-12))); o.s11.push(20 * Math.log10(Math.max(abs(s.s11), 1e-7)));
      let p = arg(s.s21); if (i) p -= TP * Math.round((p - last) / TP); last = p; o.ph.push(p * 180 / Math.PI);
      const h = f * 1e-5, a = sparam(d, f - h, ql, qc).s21, b = sparam(d, f + h, ql, qc).s21; o.gd.push(-arg(div(b, a)) / (TP * 2 * h));
    });
    return o;
  }
  const E = { E12: [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2], E24: [1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1] };
  function snap(v, s) { const L = E[s]; if (!L || !(v > 0)) return v; const e = Math.floor(Math.log10(v)); let b = 0, bd = 1e9; for (const m of [...L, 10]) { const x = m * 10 ** e, r = Math.abs(Math.log(x / v)); if (r < bd) { bd = r; b = x; } } return b; }
  /* smallest order that gives att dB at fs */
  function order(p, fs, att) { for (let N = 1; N <= 10; N++) { const d = design({ ...p, N }), pk = 0; if (-20 * Math.log10(abs(sparam(d, fs).s21)) + pk >= att) return N; } return null; }

  /* ---------------------------------------------------------------- matching
     Element list runs from the load to the source.
     {pos:'series'|'shunt', L|C} or {line:deg at f0} or {stub:'open'|'short', len:deg at f0} */
  const part = (pos, xb, w) => pos === "series" ? (xb >= 0 ? { pos, L: xb / w } : { pos, C: -1 / (w * xb) }) : (xb >= 0 ? { pos, C: xb / w } : { pos, L: -1 / (w * xb) });
  const tiny = (e, w, z0) => (e.L != null && (e.pos === "series" ? w * e.L / z0 < 1e-6 : z0 / (w * e.L) < 1e-6)) || (e.C != null && (e.pos === "series" ? 1 / (w * e.C) / z0 < 1e-6 : w * e.C * z0 < 1e-6));
  const pack = (name, el, w, z0) => ({ name, el: el.filter(e => e.line != null || e.stub || !tiny(e, w, z0)) });
  const lowpass = el => { const s = el.find(e => e.pos === "series"), h = el.find(e => e.pos === "shunt"); return s && h ? (s.L != null && h.C != null ? "low-pass" : s.C != null && h.L != null ? "high-pass" : s.L != null ? "two inductors" : "two capacitors") : "one element"; };
  function lnet(R, X, z0, f) {
    const w = TP * f, out = [], y = inv([R, X]);
    if (y[0] <= 1 / z0 + 1e-12) { // shunt at the load, then series
      const q = Math.sqrt(Math.max(0, y[0] * (1 / z0 - y[0]))); // B such that Re Z = z0
      for (const s of [1, -1]) { const B = s * q, z = inv([y[0], B]); out.push([part("shunt", B - y[1], w), part("series", -z[1], w)]); }
    }
    if (R <= z0 + 1e-9) { // series at the load, then shunt
      const q = Math.sqrt(Math.max(0, R * (z0 - R)));
      for (const s of [1, -1]) { const x = s * q, yy = inv([R, x]); out.push([part("series", x - X, w), part("shunt", -yy[1], w)]); }
    }
    const seen = new Set();
    return out.map(el => { const p = pack("", el, w, z0); p.name = `L network, ${lowpass(p.el)}`; p.order = p.el.map(e => e.pos).join("-"); return p; })
      .filter(p => { const k = JSON.stringify(p.el.map(e => [e.pos, (e.L || 0).toPrecision(5), (e.C || 0).toPrecision(5)])); if (seen.has(k)) return false; seen.add(k); return true; });
  }
  const qmin = (R, X, z0, pi) => { const r = pi ? 1 / inv([R, X])[0] : R; return Math.sqrt(Math.max(r, z0) / Math.min(r, z0) - 1); };
  function three(R, X, z0, f, Q, pi) {
    const w = TP * f; Q = Math.max(Q, qmin(R, X, z0, pi) + 1e-6);
    if (pi) {
      const y = inv([R, X]), Rp = 1 / y[0], Rv = Math.max(Rp, z0) / (Q * Q + 1), q1 = Math.sqrt(Rp / Rv - 1), q2 = Math.sqrt(z0 / Rv - 1);
      return [1, -1].map(s => pack(`Pi network, ${s > 0 ? "low" : "high"}-pass`, [part("shunt", s * q1 / Rp - y[1], w), part("series", s * Rv * (q1 + q2), w), part("shunt", s * q2 / z0, w)], w, z0));
    }
    const Rv = Math.min(R, z0) * (Q * Q + 1), q1 = Math.sqrt(Rv / R - 1), q2 = Math.sqrt(Rv / z0 - 1);
    return [1, -1].map(s => pack(`T network, ${s > 0 ? "low" : "high"}-pass`, [part("series", s * q1 * R - X, w), part("shunt", s * (q1 + q2) / Rv, w), part("series", s * q2 * z0, w)], w, z0));
  }
  function stub(R, X, z0, type) {
    const r = R / z0, x = X / z0, ts = Math.abs(r - 1) < 1e-9 ? [-x / 2] : [1, -1].map(s => (x + s * Math.sqrt(r * ((1 - r) ** 2 + x * x))) / (r - 1));
    if (Math.abs(r - 1) < 1e-9 && Math.abs(x) < 1e-9) return [];
    return ts.map(t => {
      const b = (r * r * t - (1 - x * t) * (x + t)) / (r * r + (x + t) ** 2), m = a => ((a % Math.PI) + Math.PI) % Math.PI;
      const d = m(Math.atan(t)), l = m(type === "short" ? Math.atan2(1, b) : Math.atan(-b));
      return { name: `Single ${type} stub`, el: [{ line: d * 180 / Math.PI }, { stub: type, len: l * 180 / Math.PI }] };
    }).sort((a, b) => a.el[0].line - b.el[0].line);
  }
  function apply(z, e, f, f0, z0, k) { // k = 0..1 draws the path of one element
    k = k == null ? 1 : k; const w = TP * f, tan = d => Math.tan(d * Math.PI / 180);
    if (e.line != null) { const t = tan(e.line * f / f0 * k); return mul([z0, 0], div(add(z, [0, z0 * t]), add([z0, 0], mul([0, t], z)))); }
    if (e.stub) { const t = tan(e.len * f / f0), b = (e.stub === "open" ? t : -1 / t) / z0; return inv(add(inv(z), [0, b * k])); }
    if (e.pos === "series") return add(z, [0, (e.L != null ? w * e.L : -1 / (w * e.C)) * k]);
    return inv(add(inv(z), [0, (e.C != null ? w * e.C : -1 / (w * e.L)) * k]));
  }
  // the load reactance is modelled as one series L or C that gives X at f0
  const loadZ = (R, X, f, f0) => [R, X >= 0 ? X * f / f0 : X * f0 / f];
  const gamma = (z, z0) => div(add(z, [-z0, 0]), add(z, [z0, 0]));
  const zin = (net, R, X, f, f0, z0) => net.el.reduce((z, e) => apply(z, e, f, f0, z0), loadZ(R, X, f, f0));
  /* complex linear equations A x = B, with one or more columns in B; Gauss with pivoting */
  function solve(A, B) {
    const n = A.length, M = A.map((r, i) => [...r, ...B[i]]), w = M[0].length;
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (abs(M[r][c]) > abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      const k = inv(M[c][c]); for (let j = c; j < w; j++) M[c][j] = mul(M[c][j], k);
      for (let r = 0; r < n; r++) {
        const q = M[r][c]; if (r === c || (!q[0] && !q[1])) continue;
        for (let j = c; j < w; j++) { const v = mul(q, M[c][j]); M[r][j] = [M[r][j][0] - v[0], M[r][j][1] - v[1]]; }
      }
    }
    return M.map(r => r.slice(n));
  }
  g.E101RF = { solve, add, mul, inv, div, abs, arg, proto, protoS21, design, sparam, sweep, snap, order, lnet, three, stub, qmin, apply, loadZ, gamma, zin, SERIES: Object.keys(E) };
})(globalThis);
