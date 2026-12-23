/* Electronics 101: antenna engine.
   Wires (dipole, monopole, Yagi, slot by duality): thin-wire method of moments.
   Patch: two-slot transmission-line model. Horn and dish: numerical aperture integration. SI units. */
(function (g) {
  "use strict";
  const C0 = 299792458, PI = Math.PI, MU0 = 4e-7 * PI, EPS0 = 1 / (MU0 * C0 * C0), ETA = MU0 * C0, CU = 5.8e7;
  const db = x => 10 * Math.log10(Math.max(x, 1e-12));

  /* ------------------------------------------------ method of moments, z-directed wires
     wires: [{len, r, x}], centred on z = 0; wire `feed` is driven at its centre with 1 V */
  function mom(f, wires, feed, nseg) {
    const k = 2 * PI * f / C0, w = 2 * PI * f, N = nseg | 1, M = wires.length, n = N * M;
    const wv = wires.map(q => ({ ...q, d: q.len / (N + 1) }));
    const zc = (q, i) => -q.len / 2 + (i + 1) * q.d; // centre of current cell i
    // psi: average of exp(-jkR)/(4 pi R) over a source cell of length D, at axial offset z
    const psi = (z, D, rho) => {
      const s = (Math.asinh((z + D / 2) / rho) - Math.asinh((z - D / 2) / rho)) / D;
      let re = 0, im = 0;
      for (const [u, c] of [[-0.5, 1], [0, 4], [0.5, 1]]) { const R = Math.hypot(z + u * D, rho); re += c * (Math.cos(k * R) - 1) / R; im -= c * Math.sin(k * R) / R; }
      return [(s + re / 6) / (4 * PI), im / 6 / (4 * PI)];
    };
    const Zr = Array.from({ length: n }, () => new Float64Array(n + 1)), Zi = Array.from({ length: n }, () => new Float64Array(n + 1));
    for (let a = 0; a < M; a++) for (let b = 0; b < M; b++) {
      const A = wv[a], B = wv[b], rho = a === b ? A.r : Math.hypot(A.x - B.x, 0), memo = new Map();
      const P = z => { const key = Math.round(Math.abs(z) / (A.d + B.d) * 1e7); let v = memo.get(key); if (!v) { v = psi(z, B.d, rho); memo.set(key, v); } return v; };
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const z = zc(A, i) - zc(B, j), p = (A.d + B.d) / 2, m = (A.d - B.d) / 2;
        const s0 = P(z), a1 = P(z + m), a2 = P(z - p), a3 = P(z + p), a4 = P(z - m);
        const sr = a1[0] - a2[0] - a3[0] + a4[0], si = a1[1] - a2[1] - a3[1] + a4[1], L = w * MU0 * A.d * B.d, c = 1 / (w * EPS0);
        Zr[a * N + i][b * N + j] = -L * s0[1] + c * si; Zi[a * N + i][b * N + j] = L * s0[0] - c * sr;
      }
    }
    const fi = feed * N + (N - 1) / 2; Zr[fi][n] = 1;
    for (let p = 0; p < n; p++) { // Gaussian elimination with partial pivoting
      let q = p, mx = 0; for (let i = p; i < n; i++) { const v = Zr[i][p] ** 2 + Zi[i][p] ** 2; if (v > mx) { mx = v; q = i; } }
      [Zr[p], Zr[q]] = [Zr[q], Zr[p]];[Zi[p], Zi[q]] = [Zi[q], Zi[p]];
      const pr = Zr[p], pi = Zi[p], dr = pr[p] / mx, di = -pi[p] / mx;
      for (let i = p + 1; i < n; i++) {
        const r = Zr[i], m = Zi[i], fr = r[p] * dr - m[p] * di, fm = r[p] * di + m[p] * dr;
        if (fr === 0 && fm === 0) continue;
        for (let j = p; j <= n; j++) { r[j] -= fr * pr[j] - fm * pi[j]; m[j] -= fr * pi[j] + fm * pr[j]; }
      }
    }
    const Ir = new Float64Array(n), Ii = new Float64Array(n);
    for (let p = n - 1; p >= 0; p--) {
      let a = Zr[p][n], b = Zi[p][n]; for (let j = p + 1; j < n; j++) { a -= Zr[p][j] * Ir[j] - Zi[p][j] * Ii[j]; b -= Zr[p][j] * Ii[j] + Zi[p][j] * Ir[j]; }
      const d = Zr[p][p] ** 2 + Zi[p][p] ** 2; Ir[p] = (a * Zr[p][p] + b * Zi[p][p]) / d; Ii[p] = (b * Zr[p][p] - a * Zi[p][p]) / d;
    }
    const y2 = Ir[fi] ** 2 + Ii[fi] ** 2, pin = Ir[fi] / 2;
    const gain = (th, ph) => { // linear gain
      const st = Math.sin(th), ct = Math.cos(th), sx = k * st * Math.cos(ph); let a = 0, b = 0;
      for (let q = 0; q < M; q++) for (let i = 0; i < N; i++) { const t = sx * wv[q].x + k * zc(wv[q], i) * ct, c = Math.cos(t), s = Math.sin(t), o = q * N + i; a += (Ir[o] * c - Ii[o] * s) * wv[q].d; b += (Ir[o] * s + Ii[o] * c) * wv[q].d; }
      return ETA * k * k * st * st * (a * a + b * b) / (32 * PI * PI) * 4 * PI / pin;
    };
    return { R: Ir[fi] / y2, X: -Ii[fi] / y2, gain };
  }
  const SEG = 41;
  function dipole(f, len, r) { return mom(f, [{ len, r, x: 0 }], 0, SEG); }
  function resonant(f, r) { // half-wave length with X = 0
    let lo = 0.36 * C0 / f, hi = 0.51 * C0 / f; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (dipole(f, m, r).X > 0) hi = m; else lo = m; } return (lo + hi) / 2;
  }
  function wireLoss(f, r) { return Math.sqrt(PI * f * MU0 / CU) / (2 * PI * r); } // ohm/m
  function yagi(f, p, seg) { // p: {refl, driven, dir:[len], sr, sd, r} in metres
    const w = [{ len: p.refl, r: p.r, x: -p.sr }, { len: p.driven, r: p.r, x: 0 }];
    p.dir.forEach((l, i) => w.push({ len: l, r: p.r, x: p.sd * (i + 1) }));
    return mom(f, w, 1, seg || (w.length > 9 ? 13 : 17));
  }
  function tuneDriven(f, p) { let lo = 0.40 * C0 / f, hi = 0.52 * C0 / f; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (yagi(f, { ...p, driven: m }).X > 0) hi = m; else lo = m; } return (lo + hi) / 2; }
  function yagiStart(f, nd, sr, sd, r) { const l = C0 / f, d = Array.from({ length: nd }, (_, i) => (0.448 - 0.022 * Math.min(1, i / 6) - 6 * Math.max(0, r / l - 0.0008)) * l); const p = { refl: 0.49 * l, driven: 0.46 * l, dir: d, sr: sr * l, sd: sd * l, r }; p.driven = tuneDriven(f, p); return p; }
  const front = a => a.gain(PI / 2, 0), fb = a => front(a) / Math.max(a.gain(PI / 2, PI), 1e-9);
  function yagiOpt(f, p0) { // coordinate search: gain first, then front-to-back ratio up to 20 dB
    const l = C0 / f, big = p0.dir.length > 5, score = p => { const a = yagi(f, p, big ? 9 : 13), q = db(front(a)); return q + 0.08 * Math.min(20, db(fb(a))) - (a.R < 12 ? (12 - a.R) * 0.15 : 0); };
    let p = { ...p0, dir: p0.dir.slice() }, best = score(p);
    for (const st of big ? [0.012, 0.004] : [0.012, 0.005, 0.002]) for (let it = 0; it < (big ? 3 : 4); it++) {
      let hit = false;
      const tryv = set => { for (const s of [st, -st]) { const q = { ...p, dir: p.dir.slice() }; set(q, s * l); const v = score(q); if (v > best + 1e-4) { best = v; p = q; hit = true; return; } } };
      tryv((q, s) => { q.refl += s; }); p.dir.forEach((_, i) => tryv((q, s) => { q.dir[i] += s; }));
      if (!hit) break;
    }
    p.driven = tuneDriven(f, p); return p;
  }

  /* ------------------------------------------------ pattern helpers */
  function directivity(U) { // peak / average of U(theta, phi) over the sphere
    let s = 0, m = 0; const nt = 180, np = 72;
    for (let i = 0; i < nt; i++) { const th = (i + 0.5) * PI / nt, st = Math.sin(th); for (let j = 0; j < np; j++) { const u = U(th, j * 2 * PI / np); s += u * st; } }
    for (let i = 0; i <= nt; i++) for (let j = 0; j < np; j++) m = Math.max(m, U(i * PI / nt, j * 2 * PI / np));
    return m / (s * (PI / nt) * (2 * PI / np) / (4 * PI));
  }
  function beamwidth(cut) { // cut(angle in rad) linear, peak at 0 ; returns degrees between the -3 dB points
    const p = cut(0), e = s => { for (let a = 0; a < PI; a += 2e-4) if (cut(s * a) < p / 2) return a; return NaN; }; return (e(1) + e(-1)) * 180 / PI;
  }
  const sinc = x => Math.abs(x) < 1e-6 ? 1 : Math.sin(x) / x;
  function bessel(n, x) { let s = 0; const N = 60 + Math.ceil(2 * Math.abs(x)); for (let i = 0; i < N; i++) { const t = (i + 0.5) * PI / N; s += Math.cos(n * t - x * Math.sin(t)); } return s / N; }

  /* ------------------------------------------------ rectangular patch */
  function patch(p) { // {f, er, h, tand, W?, z0}
    const f = p.f, l0 = C0 / f, k0 = 2 * PI / l0, W = p.W || l0 / 2 * Math.sqrt(2 / (p.er + 1));
    const ee = (p.er + 1) / 2 + (p.er - 1) / 2 / Math.sqrt(1 + 12 * p.h / W);
    const dL = 0.412 * p.h * (ee + 0.3) * (W / p.h + 0.264) / ((ee - 0.258) * (W / p.h + 0.8));
    const L = l0 / (2 * Math.sqrt(ee)) - 2 * dL, Le = L + 2 * dL;
    let G1 = 0, G12 = 0; const n = 400;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) * PI / n, c = Math.cos(t), v = (Math.abs(c) < 1e-9 ? k0 * W / 2 : Math.sin(k0 * W / 2 * c) / c) ** 2 * Math.sin(t) ** 3; G1 += v; G12 += v * bessel(0, k0 * L * Math.sin(t)); }
    G1 *= PI / n / (120 * PI * PI); G12 *= PI / n / (120 * PI * PI);
    const Gr = 2 * (G1 + G12), w = 2 * PI * f;
    const Qr = w * EPS0 * p.er * W * L / (2 * p.h * Gr), Qd = p.tand > 0 ? 1 / p.tand : Infinity, Qc = p.h * Math.sqrt(PI * f * MU0 * CU), Q = 1 / (1 / Qr + 1 / Qd + 1 / Qc);
    const eff = Q / Qr, Redge = eff / Gr, z0 = p.z0 || 50, inset = Redge > z0 ? L / PI * Math.acos(Math.sqrt(z0 / Redge)) : NaN;
    const U = (t, ph) => { if (t > PI / 2) return 0; const s = Math.sin(t), a = sinc(k0 * W / 2 * s * Math.sin(ph)) * Math.cos(k0 * Le / 2 * s * Math.cos(ph)); return a * a * (Math.cos(ph) ** 2 + (Math.cos(t) * Math.sin(ph)) ** 2); };
    const D = directivity(U);
    return { W, L, ee, dL, Redge, inset, Q, Qr, eff, bw: 1 / (Q * Math.SQRT2), D, G: D * eff, l0, gain: (t, ph) => U(t, ph) * D * eff, zin: x => { const v = Q * (x / f - f / x), d = 1 + v * v; return [z0 / d, -z0 * v / d]; } };
  }

  /* ------------------------------------------------ pyramidal horn */
  function hornDims(f, G, a, b) { // optimum-gain horn for a wanted linear gain, aperture efficiency 0.51
    const l = C0 / f, S = G * l * l / (4 * PI * 0.51);
    const len = B => { const A = S / B, lh = A * A / (3 * l), le = B * B / (2 * l); return [(B - b) * Math.sqrt((le / B) ** 2 - 0.25), (A - a) * Math.sqrt((lh / A) ** 2 - 0.25)]; };
    let lo = Math.max(b * 1.02, l * 1.01), hi = S / Math.max(a * 1.02, l * 1.55); if (!(hi > lo)) return null;
    const F = B => { const [e, h] = len(B); return e - h; };
    if (!(F(lo) < 0 && F(hi) > 0)) return null;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (F(m) < 0) lo = m; else hi = m; }
    return { A: S / lo, B: lo, P: len(lo)[0] };
  }
  function horn(f, a, b, A, B, P) { // aperture A (H-plane) x B (E-plane), axial length P
    const l = C0 / f, k = 2 * PI / l, Rh = P * A / Math.max(A - a, 1e-9), Re = P * B / Math.max(B - b, 1e-9), n = 160;
    const cut = (D, R, tap) => u => { let x = 0, y = 0; for (let i = 0; i < n; i++) { const s = ((i + 0.5) / n - 0.5) * D, m = tap ? Math.cos(PI * s / D) : 1, t = k * (s * u - s * s / (2 * R)); x += m * Math.cos(t); y += m * Math.sin(t); } return (x * x + y * y) / (n * n); };
    const fe = cut(B, Re, false), fh = cut(A, Rh, true), D = 4 * PI / (l * l) * A * B * fe(0) * fh(0) / 0.5, pe = fe(0), ph0 = fh(0);
    const tab = fn => { const T = Array.from({ length: 1201 }, (_, i) => fn(i / 1200)); return u => { const x = Math.min(1199.999, Math.abs(u) * 1200), i = Math.floor(x); return T[i] + (T[i + 1] - T[i]) * (x - i); }; };
    const te = tab(fe), th = tab(fh);
    const gain = (t, p) => t > PI / 2 ? 0 : D * te(Math.sin(t) * Math.sin(p)) / pe * th(Math.sin(t) * Math.cos(p)) / ph0 * ((1 + Math.cos(t)) / 2) ** 2;
    return { D, gain, eff: D * l * l / (4 * PI * A * B), se: B * B / (8 * l * Re), sh: A * A / (8 * l * Rh), fc: C0 / (2 * a), bwE: beamwidth(x => gain(Math.abs(x), PI / 2)), bwH: beamwidth(x => gain(Math.abs(x), 0)) };
  }

  /* ------------------------------------------------ parabolic reflector */
  function dish(f, D, fd, taper, rms, other) { // taper = edge illumination in dB (positive), rms in m
    const l = C0 / f, k = 2 * PI / l, th0 = 2 * Math.atan(1 / (4 * fd)), sl = 40 * Math.log10(1 / Math.cos(th0 / 2));
    const q = Math.max(0.05, (taper - sl) / (-20 * Math.log10(Math.cos(Math.min(th0, 1.5)))));
    const E = r => { const t = 2 * Math.atan(r / (4 * fd)); return Math.pow(Math.max(0, Math.cos(t)), q) * Math.cos(t / 2) ** 2; };
    const n = 300; let s1 = 0, s2 = 0; for (let i = 0; i < n; i++) { const r = (i + 0.5) / n, e = E(r); s1 += e * r / n; s2 += e * e * r / n; }
    const et = 2 * s1 * s1 / s2, es = 1 - Math.pow(Math.max(0, Math.cos(th0)), 2 * q + 1), er = Math.exp(-((4 * PI * rms / l) ** 2)), eta = et * es * er * (other || 1);
    const G = eta * (PI * D / l) ** 2, ka = k * D / 2;
    const m = Math.min(500, Math.max(80, Math.ceil(ka))), raw = u => { let s = 0; for (let i = 0; i < m; i++) { const r = (i + 0.5) / m; s += E(r) * bessel(0, ka * r * u) * r / m; } return (s / s1) ** 2; };
    // table over 12 beam-lobes, then a smooth envelope that falls 9 dB per octave
    const um = Math.min(1, 12 * PI / ka), T = Array.from({ length: 481 }, (_, i) => raw(um * i / 480)), env = 8 / (PI * Math.pow(ka * um, 3)) * 0.5;
    const cut = u => { u = Math.abs(u); if (u >= um) return Math.min(1, env * (um / u) ** 3); const x = u / um * 480, i = Math.min(479, Math.floor(x)); return T[i] + (T[i + 1] - T[i]) * (x - i); };
    let sll = 0, i = 1; while (i < 480 && T[i + 1] < T[i]) i++; for (; i < 481; i++) sll = Math.max(sll, T[i]);
    return { G, eta, et, es, er, q, F: fd * D, depth: D / (16 * fd), th0, sll: db(sll), bw: beamwidth(x => cut(Math.sin(Math.min(Math.abs(x), PI / 2)))), gain: t => t > PI / 2 ? 0 : G * cut(Math.sin(t)), l };
  }

  /* ------------------------------------------------ circular loop, uniform current */
  function loop(f, a, N, r) {
    const l = C0 / f, k = 2 * PI / l, ka = k * a, n = 200; let s = 0;
    for (let i = 0; i < n; i++) s += bessel(2, 2 * ka * (i + 0.5) / n) * 2 * ka / n;
    const Rr = ETA * PI / 2 * ka * s * N * N, L = MU0 * N * N * a * (Math.log(8 * a / r) - 2), Rl = N * 2 * PI * a * wireLoss(f, r), w = 2 * PI * f, eff = Rr / (Rr + Rl);
    const U = t => bessel(1, ka * Math.sin(t)) ** 2, D = directivity(U); let m = 0; for (let i = 0; i <= 180; i++) m = Math.max(m, U(i * PI / 180));
    return { Rr, Rl, L, eff, Q: w * L / (Rr + Rl), C: 1 / (w * w * L), D, circ: 2 * PI * a / l, gain: t => U(t) / m * D * eff };
  }
  const ANT = { C0, ETA, db, mom, dipole, resonant, wireLoss, yagi, yagiStart, yagiOpt, tuneDriven, front, fb, directivity, beamwidth, bessel, patch, hornDims, horn, dish, loop };
  g.E101Ant = ANT;
})(globalThis);
