/* Electronics 101: transmission-line engine.
   1. Closed-form microstrip: Hammerstad & Jensen (1980), Kirschning & Jansen (1982, 1984).
   2. 2D electrostatic solver (finite volume, graded mesh, conjugate gradient).
   All lengths are in mm, frequencies in GHz, unless a name says otherwise. */
(function (g) {
  "use strict";
  const C0 = 299792458, MU0 = 4e-7 * Math.PI, EPS0 = 1 / (MU0 * C0 * C0), ETA0 = MU0 * C0, NP = 20 / Math.LN10;

  /* ---------------------------------------------------- closed-form microstrip */
  function z01(u) { // impedance of the strip in air
    const F = 6 + (2 * Math.PI - 6) * Math.exp(-Math.pow(30.666 / u, 0.7528));
    return ETA0 / (2 * Math.PI) * Math.log(F / u + Math.sqrt(1 + 4 / (u * u)));
  }
  function eeHJ(u, er) {
    const a = 1 + Math.log((u ** 4 + (u / 52) ** 2) / (u ** 4 + 0.432)) / 49 + Math.log(1 + (u / 18.1) ** 3) / 18.7;
    const b = 0.564 * Math.pow((er - 0.9) / (er + 3), 0.053);
    return (er + 1) / 2 + (er - 1) / 2 * Math.pow(1 + 10 / u, -a * b);
  }
  function widths(w, h, t, er) {
    const u = w / h, T = t / h;
    if (!(T > 0)) return { u1: u, ur: u };
    const coth = 1 / Math.tanh(Math.sqrt(6.517 * u));
    const d1 = T / Math.PI * Math.log(1 + 4 * Math.E / (T * coth * coth));
    return { u1: u + d1, ur: u + d1 * (1 + 1 / Math.cosh(Math.sqrt(er - 1))) / 2 };
  }
  function statics(w, h, t, er) {
    const { u1, ur } = widths(w, h, t, er), e = eeHJ(ur, er);
    return { z0: z01(ur) / Math.sqrt(e), ee: e * (z01(u1) / z01(ur)) ** 2, u: ur };
  }
  function dispersion(u, er, e0, z0, fn) { // fn = f*h in GHz*mm
    if (!(fn > 0)) return { ee: e0, z: z0 };
    const E = Math.exp, P = Math.pow;
    const P1 = 0.27488 + (0.6315 + 0.525 / P(1 + 0.0157 * fn, 20)) * u - 0.065683 * E(-8.7513 * u);
    const P2 = 0.33622 * (1 - E(-0.03442 * er));
    const P3 = 0.0363 * E(-4.6 * u) * (1 - E(-P(fn / 38.7, 4.97)));
    const P4 = 1 + 2.751 * (1 - E(-P(er / 15.916, 8)));
    const ee = er - (er - e0) / (1 + P1 * P2 * P((0.1844 + P3 * P4) * fn, 1.5763));
    const R1 = 0.03891 * P(er, 1.4), R2 = 0.267 * P(u, 7), R3 = 4.766 * E(-3.228 * P(u, 0.641));
    const R4 = 0.016 + P(0.0514 * er, 4.524), R5 = P(fn / 28.843, 12), R6 = 22.2 * P(u, 1.92);
    const R7 = 1.206 - 0.3144 * E(-R1) * (1 - E(-R2));
    const R8 = 1 + 1.275 * (1 - E(-0.004625 * R3 * P(er, 1.674) * P(fn / 18.365, 2.745)));
    const q = P(er - 1, 6);
    const R9 = 5.086 * R4 * R5 / (0.3838 + 0.386 * R4) * E(-R6) / (1 + 1.2992 * R5) * q / (1 + 10 * q);
    const R10 = 0.00044 * P(er, 2.136) + 0.0184, x = P(fn / 19.47, 6), R11 = x / (1 + 0.0962 * x);
    const R12 = 1 / (1 + 0.00245 * u * u);
    const R13 = 0.9408 * P(ee, R8) - 0.9603, R14 = (0.9408 - R9) * P(e0, R8) - 0.9603;
    const R15 = 0.707 * R10 * P(fn / 12.3, 1.097);
    const R16 = 1 + 0.0503 * er * er * R11 * (1 - E(-P(u / 15, 6)));
    const R17 = R7 * (1 - 1.1241 * R12 / R16 * E(-0.026 * P(fn, 1.15656) - R15));
    return { ee, z: z0 * P(R13 / R14, R17) };
  }
  const skinRs = (fGHz, sigma) => Math.sqrt(Math.PI * fGHz * 1e9 * MU0 / sigma);
  const skinDepth = (fGHz, sigma) => 1e6 / Math.sqrt(Math.PI * fGHz * 1e9 * MU0 * sigma); // um
  const roughK = (roughUm, dUm) => 1 + 2 / Math.PI * Math.atan(1.4 * (roughUm / dUm) ** 2);

  /* p: {w,h,t,er,tand,f,sigma,rough(um),disp} */
  function microstrip(p) {
    const s = statics(p.w, p.h, p.t, p.er);
    const at = f => p.disp === false ? { ee: s.ee, z: s.z0 } : dispersion(s.u, p.er, s.ee, s.z0, f * p.h);
    const d = at(p.f), f = p.f, fHz = f * 1e9;
    // group velocity from the derivative of beta
    const n = x => x * Math.sqrt(at(x).ee), df = f * 1e-3;
    const ng = (n(f + df) - n(f - df)) / (2 * df);
    // conductor loss: Wheeler incremental inductance on the air line
    const Rs = skinRs(f, p.sigma), delta = skinDepth(f, p.sigma), t = Math.max(p.t, 1e-6);
    const zAir = k => { const x = widths(p.w - 2 * k, p.h + 2 * k, t - 2 * k, 1); return z01(x.u1); };
    const k = Math.min(t, p.w, p.h) * 1e-3;
    const dZ = (zAir(k) - zAir(-k)) / (2 * k) * 1e3; // ohm per metre of recession
    const rough = roughK(p.rough || 0, delta);
    const ac = Rs * dZ / (2 * s.z0 * ETA0) * NP * rough;
    const ad = p.er > 1 ? NP * Math.PI * fHz / C0 * (p.er / Math.sqrt(d.ee)) * (d.ee - 1) / (p.er - 1) * p.tand : 0;
    const vp = C0 / Math.sqrt(d.ee), lg = vp / fHz * 1e3;
    return {
      z0: d.z, z0dc: s.z0, ee: d.ee, eedc: s.ee, vp, vg: C0 / ng, lg, l0: C0 / fHz * 1e3,
      ac, ad, a: ac + ad, delta, rough, u: p.w / p.h, delay: 1e9 / vp, // ps/mm
      thin: p.t < 3 * delta / 1e3,
      // first higher-order (transverse) mode, GHz
      fc: C0 / (Math.sqrt(p.er) * (2 * p.w + 0.8 * p.h) * 1e-3) / 1e9
    };
  }
  function synth(z, p) { // width for a target impedance, by bisection
    let lo = p.h * 1e-3, hi = p.h * 200;
    const Z = w => { const s = statics(w, p.h, p.t, p.er); return p.disp === false ? s.z0 : dispersion(s.u, p.er, s.ee, s.z0, p.f * p.h).z; };
    if (z > Z(lo) || z < Z(hi)) return NaN;
    for (let i = 0; i < 80; i++) { const m = Math.sqrt(lo * hi); if (Z(m) > z) lo = m; else hi = m; }
    return Math.sqrt(lo * hi);
  }

  /* ---------------------------------------------------- 2D field solver
     The half space x >= 0 is solved. The plane x = 0 is a magnetic wall
     ("even", also used for a single trace) or an electric wall ("odd").
     s: {type:'ms'|'sl', w, h, t, er, b, gap(null = single)} ; h = height of the trace above
     the lower ground, b = distance between the two grounds (stripline). */
  function keys(s) {
    const pair = s.gap != null, x0 = pair ? s.gap / 2 : 0, x1 = x0 + (pair ? s.w : s.w / 2);
    const ref = s.type === "sl" ? s.b : s.h;
    const xs = pair ? [0, x0, x1, x1 + (s.type === "sl" ? 4 : 16) * ref + 2 * s.w] : [0, x1, x1 + (s.type === "sl" ? 4 : 16) * ref + 2 * s.w];
    const ys = s.type === "sl" ? [0, s.h, s.h + s.t, s.b] : [0, s.h, s.h + s.t, s.h + s.t + 16 * s.h + 2 * s.w];
    return { xs, ys, x0, x1 };
  }
  const RATIO = 1.2;
  // nodes in [a,b], graded towards the flagged ends, as fractions 0..1
  function graded(n, left, right, q) {
    const r = [], k = Math.pow(RATIO, 1 / q); // refining q splits every cell evenly
   
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const d = left && right ? Math.min(i, n - 1 - i) : left ? i : right ? n - 1 - i : 0;
      const v = Math.pow(k, d); r.push(v); sum += v;
    }
    let c = 0; const out = [0];
    for (const v of r) { c += v / sum; out.push(c); }
    out[n] = 1; return out;
  }
  function mesh(ks, plan, q) {
    const out = [ks[0]];
    for (let i = 0; i < plan.length; i++) {
      const f = graded(...plan[i], q), a = ks[i], b = ks[i + 1];
      for (let j = 1; j < f.length; j++) out.push(a + (b - a) * f[j]);
    }
    return out;
  }
  function solve(s, mode, opt) {
    opt = opt || {};
    const q = opt.q || 1, k = keys(s), pair = s.gap != null, n = v => Math.round(v * q);
    const X = mesh(k.xs, pair ? [[n(16), 0, 1], [n(26), 1, 1], [n(34), 1, 0]] : [[n(20), 0, 1], [n(36), 1, 0]], q);
    const Y = mesh(k.ys, s.type === "sl" ? [[n(26), 1, 1], [n(8), 1, 1], [n(26), 1, 1]] : [[n(28), 1, 1], [n(8), 1, 1], [n(36), 1, 0]], q);
    const nx = X.length, ny = Y.length, N = nx * ny, e = 1e-9 * (s.h + s.w);
    const er = opt.air ? 1 : s.er;
    const cell = j => s.type === "sl" || Y[j + 1] <= s.h + e ? er : 1;
    const aE = new Float64Array(N), aN = new Float64Array(N), D = new Float64Array(N);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const p = j * nx + i;
      if (i < nx - 1) {
        let c = 0; if (j < ny - 1) c += cell(j) * (Y[j + 1] - Y[j]); if (j > 0) c += cell(j - 1) * (Y[j] - Y[j - 1]);
        aE[p] = c / 2 / (X[i + 1] - X[i]);
      }
      if (j < ny - 1) {
        let c = 0; if (i < nx - 1) c += X[i + 1] - X[i]; if (i > 0) c += X[i] - X[i - 1];
        aN[p] = cell(j) * c / 2 / (Y[j + 1] - Y[j]);
      }
    }
    const V = new Float64Array(N), fix = new Uint8Array(N);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const p = j * nx + i;
      if (X[i] >= k.x0 - e && X[i] <= k.x1 + e && Y[j] >= s.h - e && Y[j] <= s.h + s.t + e) { fix[p] = 1; V[p] = 1; }
      else if (j === 0 || j === ny - 1 || i === nx - 1 || (i === 0 && mode === "odd")) fix[p] = 1;
      D[p] = aE[p] + aN[p] + (i ? aE[p - 1] : 0) + (j ? aN[p - nx] : 0);
    }
    // conjugate gradient with an incomplete Cholesky preconditioner
    const W = i => !fix[i], A = (x, y) => {
      for (let p = 0; p < N; p++) {
        if (fix[p]) { y[p] = 0; continue; }
        let v = D[p] * x[p];
        if (p % nx < nx - 1) v -= aE[p] * x[p + 1]; if (p % nx) v -= aE[p - 1] * x[p - 1];
        if (p + nx < N) v -= aN[p] * x[p + nx]; if (p >= nx) v -= aN[p - nx] * x[p - nx];
        y[p] = v;
      }
    };
    const L = new Float64Array(N), r = new Float64Array(N), z = new Float64Array(N), d = new Float64Array(N), Ad = new Float64Array(N);
    for (let p = 0; p < N; p++) if (W(p)) {
      let v = D[p];
      if (p % nx && W(p - 1)) v -= aE[p - 1] ** 2 / L[p - 1];
      if (p >= nx && W(p - nx)) v -= aN[p - nx] ** 2 / L[p - nx];
      L[p] = v;
    }
    const pre = () => {
      for (let p = 0; p < N; p++) if (W(p)) {
        let v = r[p];
        if (p % nx && W(p - 1)) v += aE[p - 1] * z[p - 1]; if (p >= nx && W(p - nx)) v += aN[p - nx] * z[p - nx];
        z[p] = v / L[p];
      }
      for (let p = N - 1; p >= 0; p--) if (W(p)) {
        let v = 0;
        if (p % nx < nx - 1 && W(p + 1)) v += aE[p] * z[p + 1]; if (p + nx < N && W(p + nx)) v += aN[p] * z[p + nx];
        z[p] += v / L[p];
      }
    };
    A(V, Ad); for (let p = 0; p < N; p++) r[p] = fix[p] ? 0 : -Ad[p];
    pre(); d.set(z);
    let rz = 0; for (let p = 0; p < N; p++) rz += r[p] * z[p];
    const stop = rz * 1e-14;
    for (let it = 0; it < 600 && rz > stop; it++) {
      A(d, Ad); let dA = 0; for (let p = 0; p < N; p++) dA += d[p] * Ad[p];
      const al = rz / dA; for (let p = 0; p < N; p++) { V[p] += al * d[p]; r[p] -= al * Ad[p]; }
      pre(); let nz = 0; for (let p = 0; p < N; p++) nz += r[p] * z[p];
      const be = nz / rz; rz = nz; for (let p = 0; p < N; p++) d[p] = z[p] + be * d[p];
    }
    let U = 0;
    for (let p = 0; p < N; p++) {
      if (p % nx < nx - 1) U += aE[p] * (V[p + 1] - V[p]) ** 2;
      if (p + nx < N) U += aN[p] * (V[p + nx] - V[p]) ** 2;
    }
    return { X, Y, nx, ny, V, C: EPS0 * U * (pair ? 1 : 2) }; // F/m per trace
  }
  /* Two mesh densities, extrapolated to zero cell size. */
  function cap(s, mode, air) {
    const c1 = solve(s, mode, { air, q: 0.7 }).C, c2 = solve(s, mode, { air, q: 1.4 }).C;
    return c2 - (c1 - c2) * EXTRAP;
  }
  const EXTRAP = 0.8; // corner singularity: error is close to first order in cell size
  /* Line parameters for one mode. loss: {f, sigma, tand, rough} is optional. */
  function modeLine(s, mode, loss) {
    const C = cap(s, mode, false), Ca = cap(s, mode, true);
    const ee = C / Ca, z0 = 1 / (C0 * Math.sqrt(C * Ca)), za = 1 / (C0 * Ca);
    const out = { C, L: 1 / (C0 * C0 * Ca), ee, z0, za, q: s.er > 1 ? (s.er / ee) * (ee - 1) / (s.er - 1) : 0 };
    if (loss) {
      const k = Math.min(s.t, s.w, s.h, s.gap || 1e9) * 0.04;
      const rec = m => { const o = { ...s, w: s.w - 2 * m, t: s.t - 2 * m, h: s.h + 2 * m }; if (s.gap != null) o.gap = s.gap + 2 * m; if (s.b) o.b = s.b + 2 * m; return 1 / (C0 * solve(o, mode, { air: true }).C); };
      out.dZ = (rec(k) - rec(-k)) / (2 * k) * 1e3;
      Object.assign(out, lossAt(out, loss.f, loss));
    }
    return out;
  }
  function lossAt(m, f, l) {
    const Rac = skinRs(f, l.sigma) * m.dZ / ETA0 * roughK(l.rough || 0, skinDepth(f, l.sigma));
    return { Rac, ac: NP * Rac / (2 * m.z0), ad: NP * Math.PI * f * 1e9 * Math.sqrt(m.ee) / C0 * m.q * l.tand };
  }
  /* Width for a target single-ended ('z0') or differential ('zdiff') impedance. */
  function synthField(s, target, diff) {
    let lo = Math.log(s.h * 0.03), hi = Math.log((s.b || s.h) * 12);
    const Z = lw => { const m = { ...s, w: Math.exp(lw) }; return (diff ? 2 : 1) / (C0 * Math.sqrt(cap(m, diff ? "odd" : "even") * cap(m, diff ? "odd" : "even", true))); };
    let zl = Z(lo), zh = Z(hi); if (target > zl || target < zh) return NaN;
    for (let i = 0; i < 14; i++) { // regula falsi with a bisection safeguard
      let m = lo + (hi - lo) * (zl - target) / (zl - zh); if (i % 3 === 2) m = (lo + hi) / 2;
      const z = Z(m); if (Math.abs(z / target - 1) < 2e-4) return Math.exp(m);
      if (z > target) { lo = m; zl = z; } else { hi = m; zh = z; }
    }
    return Math.exp((lo + hi) / 2);
  }
  /* Even and odd modes of a pair, and the coupling between the traces. */
  function pair(s, loss) {
    const e = modeLine(s, "even", loss), o = modeLine(s, "odd", loss);
    const kL = (e.L - o.L) / (e.L + o.L), kC = (o.C - e.C) / (o.C + e.C);
    return { e, o, zdiff: 2 * o.z0, zcom: e.z0 / 2, kL, kC, kb: (kL + kC) / 4, z0: Math.sqrt((e.L + o.L) / (e.C + o.C)), delay: Math.sqrt((e.L + o.L) * (e.C + o.C)) / 2 * 1e9 };
  }
  g.E101Field = { C0, MU0, EPS0, ETA0, NP, microstrip, synth, statics, solve, cap, modeLine, lossAt, synthField, pair, skinDepth, skinRs, roughK };
})(globalThis);
