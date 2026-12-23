/* Electronics 101: channel (reflections, eye) and power-network engine. */
(function (g) {
  "use strict";
  const cx = {
    mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
    div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
    add: (a, b) => [a[0] + b[0], a[1] + b[1]],
    sqrt: a => { const m = Math.hypot(a[0], a[1]), r = Math.sqrt((m + a[0]) / 2), i = Math.sqrt(Math.max(0, (m - a[0]) / 2)); return [r, a[1] < 0 ? -i : i]; },
    abs: a => Math.hypot(a[0], a[1])
  };
  function fft(re, im, inv) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= n; len <<= 1) {
      const a = (inv ? 2 : -2) * Math.PI / len, h = len >> 1;
      for (let k = 0; k < h; k++) {
        const wr = Math.cos(a * k), wi = Math.sin(a * k);
        for (let i = k; i < n; i += len) {
          const j = i + h, xr = re[j] * wr - im[j] * wi, xi = re[j] * wi + im[j] * wr;
          re[j] = re[i] - xr; im[j] = im[i] - xi; re[i] += xr; im[i] += xi;
        }
      }
    }
    if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
  /* line: {L, C (per metre), rdc (ohm/m), rac (ohm/m at 1 GHz), tan (effective loss tangent)}
     net:  {len (m), rs, cs (driver C), rl (Infinity = open), cl}  -> [V at line input, V at load] / Vsource */
  function transfer(f, line, net) {
    const w = 2 * Math.PI * f;
    const yl = [net.rl === Infinity ? 0 : 1 / net.rl, w * net.cl];
    if (f <= 0) {
      const R = line.rdc * net.len, G = yl[0], i = G / (1 + G * (net.rs + R)); // current for 1 V
      return [[1 - i * net.rs, 0], [1 - i * (net.rs + R), 0]];
    }
    const rs = line.rac * Math.sqrt(f / 1e9), r = Math.hypot(line.rdc, rs);
    // causal pairs: skin effect adds R/w of inductance, dielectric C falls slowly with log f
    const C = line.C * (1 - 2 * line.tan / Math.PI * Math.log(f / 1e9));
    const Z = [r, w * line.L + rs], Y = [w * C * line.tan, w * C];
    const gm = cx.sqrt(cx.mul(Z, Y)), z0 = cx.sqrt(cx.div(Z, Y));
    const a = gm[0] * net.len, b = gm[1] * net.len;
    const ch = [Math.cosh(a) * Math.cos(b), Math.sinh(a) * Math.sin(b)], sh = [Math.sinh(a) * Math.cos(b), Math.cosh(a) * Math.sin(b)];
    // for VL = 1: V1 = ch + z0 sh YL ; I1 = sh/z0 + ch YL
    const V1 = cx.add(ch, cx.mul(cx.mul(z0, sh), yl)), I1 = cx.add(cx.div(sh, z0), cx.mul(ch, yl));
    const Is = cx.add(I1, cx.mul([0, w * net.cs], V1)), Vs = cx.add(V1, [Is[0] * net.rs, Is[1] * net.rs]);
    return [cx.div(V1, Vs), cx.div([1, 0], Vs)];
  }
  /* periodic drive -> steady-state waveforms */
  function respond(v, T, line, net) {
    const n = v.length, re = Float64Array.from(v), im = new Float64Array(n); fft(re, im);
    const a = [new Float64Array(n), new Float64Array(n)], b = [new Float64Array(n), new Float64Array(n)];
    for (let k = 0; k <= n / 2; k++) {
      const H = transfer(k / T, line, net);
      [[a, H[0]], [b, H[1]]].forEach(([o, h]) => {
        const x = cx.mul([re[k], im[k]], h); o[0][k] = x[0]; o[1][k] = x[1];
        if (k && k < n / 2) { o[0][n - k] = x[0]; o[1][n - k] = -x[1]; }
      });
    }
    fft(a[0], a[1], true); fft(b[0], b[1], true);
    return [a[0], b[0]];
  }
  const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : (1 - Math.cos(Math.PI * x)) / 2;
  const EDGE = 0.5903; // 10-90 % part of a raised-cosine edge
  function step(line, net, V, tr) {
    const td = net.len * Math.sqrt(line.L * line.C), tau = Math.min(net.rs, net.rl) * net.cl;
    const show = Math.max(12 * td, 6 * tr, 8 * tau), T = show * 4, n = 8192, dt = T / n, v = new Float64Array(n), te = tr / EDGE;
    const t0 = show * 0.05;
    for (let i = 0; i < n; i++) { const t = i * dt; v[i] = V * (smooth((t - t0) / te) - smooth((t - t0 - T / 2) / te)); }
    const [a, b] = respond(v, T, line, net), m = Math.floor(n / 4), t = [], src = [], near = [], far = [];
    for (let i = 0; i < m; i += 2) { t.push(i * dt); src.push(v[i]); near.push(a[i]); far.push(b[i]); }
    const vf = V * transfer(0, line, net)[1][0]; // settled level
    const pk = Math.max(...far), over = Math.max(0, (pk - vf) / vf);
    const i0 = far.findIndex(x => x >= vf * 0.999), under = i0 < 0 ? 0 : Math.max(0, (vf - Math.min(...far.slice(far.indexOf(pk)))) / vf);
    let ts = NaN; for (let i = far.length - 1; i >= 0; i--) if (Math.abs(far[i] / vf - 1) > 0.05) { ts = t[Math.min(i + 1, t.length - 1)] - t0; break; }
    return { t, src, near, far, vf, over, under, settle: ts, td };
  }
  function prbs7() { let s = 0x7f; const o = []; for (let i = 0; i < 127; i++) { const b = ((s >> 6) ^ (s >> 5)) & 1; o.push(s >> 6 & 1); s = ((s << 1) | b) & 0x7f; } o.push(0); return o; }
  function eye(line, net, V, tr, rate) {
    const bits = prbs7(), spb = 64, n = bits.length * spb, T = bits.length / rate, dt = 1 / rate / spb, v = new Float64Array(n);
    const te = Math.min(tr / EDGE, 1 / rate);
    for (let i = 0; i < n; i++) { const b = Math.floor(i / spb), p = bits[(b + 127) % 128], c = bits[b]; v[i] = V * (p + (c - p) * smooth((i - b * spb) * dt / te)); }
    const far = respond(v, T, line, net)[1];
    let hi = 0, lo = 0; for (let i = 0; i < n; i++) { hi = Math.max(hi, far[i]); lo = Math.min(lo, far[i]); }
    // delay: best correlation of the received pattern with the bits, sampled at each phase
    let best = { open: -Infinity };
    for (let d = 0; d < n; d++) {
      let m1 = Infinity, m0 = -Infinity;
      for (let b = 0; b < 128; b++) { const x = far[(d + b * spb) % n]; if (bits[b]) { if (x < m1) m1 = x; } else if (x > m0) m0 = x; if (m1 - m0 < best.open) break; }
      if (m1 - m0 > best.open) best = { open: m1 - m0, d, m1, m0 };
    }
    const vth = (best.m1 + best.m0) / 2; let w = 0;
    if (best.open > 0) {
      const ok = d => { for (let b = 0; b < 128; b++) if ((far[(d + b * spb + n) % n] > vth) !== !!bits[b]) return false; return true; };
      let l = 0, r = 0; while (l < spb && ok(best.d - l - 1)) l++; while (r < spb && ok(best.d + r + 1)) r++; w = Math.min(1, (l + r + 1) / spb);
    }
    const swing = V * transfer(0, line, net)[1][0];
    return { far, spb, bits: 128, start: (best.d - spb + n) % n, height: Math.max(0, best.open), width: w, vth, hi, lo, ui: 1 / rate, swing };
  }

  /* ---------------------------------------------------------------- PDN
     p: {rv, lv, caps:[{c,esr,esl,n}], cp (plane C), rp, die:{l,r,c}|null}  SI units */
  function pdnZ(f, p) {
    const w = 2 * Math.PI * f, y = (r, x) => { const d = r * r + x * x; return [r / d, -x / d]; };
    let Y = y(p.rv, w * p.lv);
    for (const c of p.caps) if (c.n > 0 && c.c > 0) { const t = y(c.esr, w * c.esl - 1 / (w * c.c)); Y = [Y[0] + t[0] * c.n, Y[1] + t[1] * c.n]; }
    if (p.cp > 0) { const t = y(p.rp || 1e-4, -1 / (w * p.cp)); Y = cx.add(Y, t); }
    let Z = cx.div([1, 0], Y);
    if (p.die) { Z = [Z[0] + p.die.r, Z[1] + w * p.die.l]; const yd = y(p.die.rd, -1 / (w * p.die.c)); Z = cx.div([1, 0], cx.add(cx.div([1, 0], Z), yd)); }
    return cx.abs(Z);
  }
  const logspace = (a, b, n) => Array.from({ length: n }, (_, i) => a * Math.pow(b / a, i / (n - 1)));
  function worst(p, zt, f0, f1) { let m = { r: 0 }; for (const f of logspace(f0, f1, 300)) { const z = pdnZ(f, p); if (z / zt > m.r) m = { r: z / zt, f, z }; } return m; }
  /* Greedy: add the library part that lowers the worst violation the most. */
  function pdnFix(p, zt, f0, f1, lib, max) {
    const q = { ...p, caps: p.caps.map(c => ({ ...c })) };
    const pen = x => logspace(f0, f1, 160).reduce((s, f) => s + Math.max(0, Math.log(pdnZ(f, x) / zt)) ** 2, 0);
    let now = pen(q), added = 0;
    while (now > 1e-9 && added < max) {
      let best = null;
      for (const l of lib) {
        let c = q.caps.find(k => k.c === l.c && k.esl === l.esl), fresh = !c;
        if (fresh) { c = { ...l, n: 0 }; q.caps.push(c); }
        for (const k of [1, 4]) { c.n += k; const v = (now - pen(q)) / Math.pow(k, 0.7); c.n -= k; if (!best || v > best.v) best = { v, l, k }; }
        if (fresh) q.caps.pop();
      }
      if (!best || best.v <= 1e-7) break;
      let c = q.caps.find(k => k.c === best.l.c && k.esl === best.l.esl); if (!c) { c = { ...best.l, n: 0 }; q.caps.push(c); }
      c.n += best.k; added += best.k; now = pen(q);
    }
    return { p: q, added, ok: worst(q, zt, f0, f1).r <= 1.001 };
  }

  /* ------------------------------------------------------ DC drop, trace, via */
  const RHO20 = 1.724e-8, TC = 0.00393;
  const rho = T => RHO20 * (1 + TC * (T - 20));
  const ipcArea = (I, dT, inner) => Math.pow(I / ((inner ? 0.024 : 0.048) * Math.pow(dT, 0.44)), 1 / 0.725); // mil^2
  const ipcRise = (I, a, inner) => Math.pow(I / ((inner ? 0.024 : 0.048) * Math.pow(a, 0.725)), 1 / 0.44);
  /* mm in, SI out */
  function trace(w, t, len, I, Tamb, inner) {
    const A = w * t, a = A / 6.4516e-4, dT = I > 0 ? ipcRise(I, a, inner) : 0, R = rho(Tamb + dT) * len / A * 1e3;
    return { R, V: I * R, P: I * I * R, dT, J: I / A, squares: len / w };
  }
  function via(d, plate, len, T) { // finished hole d, mm
    const A = Math.PI * ((d / 2 + plate) ** 2 - (d / 2) ** 2);
    return { R: rho(T) * len / A * 1e3, L: 0.2 * len * (Math.log(4 * len / (d + 2 * plate)) + 1) * 1e-9, area: A };
  }
  g.E101SIPI = { cx, fft, transfer, step, eye, pdnZ, pdnFix, worst, logspace, trace, via, ipcArea };
})(globalThis);
