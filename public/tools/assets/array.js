/* Electronics 101: phased arrays (linear, planar, and any element positions). Broadside is z. The elements are in the x-y plane. */
(function (g) {
  "use strict";
  const RAD = Math.PI / 180;
  const cheb = (n, x) => Math.abs(x) <= 1 ? Math.cos(n * Math.acos(x)) : (x < 0 && n % 2 ? -1 : 1) * Math.cosh(n * Math.acosh(Math.abs(x)));
  /* element amplitudes, largest = 1. sll = sidelobe level in dB, positive */
  function taper(kind, N, sll) {
    let w = Array(N).fill(1);
    if (N < 3 || kind === "uniform") return w;
    if (kind === "cosine") w = w.map((_, i) => 0.1 + 0.9 * Math.cos(Math.PI * ((i + 0.5) / N - 0.5)));
    else if (kind === "cheb") { // Dolph: sample the pattern, then transform it back
      const x0 = Math.cosh(Math.acosh(10 ** (sll / 20)) / (N - 1));
      w = w.map((_, i) => { let s = 0; for (let k = 0; k < N; k++) s += cheb(N - 1, x0 * Math.cos(Math.PI * k / N)) * Math.cos(2 * Math.PI * k * (i - (N - 1) / 2) / N); return s; });
    } else { // Taylor, 5 equal sidelobes
      const nb = 5, A = Math.acosh(10 ** (sll / 20)) / Math.PI, s2 = nb * nb / (A * A + (nb - 0.5) ** 2), F = [];
      for (let m = 1; m < nb; m++) {
        let a = 1, b = 1;
        for (let n = 1; n < nb; n++) { a *= 1 - m * m / (s2 * (A * A + (n - 0.5) ** 2)); if (n !== m) b *= 1 - m * m / (n * n); }
        F.push((m % 2 ? 1 : -1) * a / (2 * b));
      }
      w = w.map((_, i) => 1 + 2 * F.reduce((q, f, m) => q + f * Math.cos(2 * Math.PI * (m + 1) * ((i + 0.5) / N - 0.5)), 0));
    }
    const mx = Math.max(...w); return w.map(v => v / mx);
  }
  /* phase of each element in degrees; bits = 0 is an ideal phase shifter */
  function phases(N, d, u0, bits) {
    const q = bits ? 360 / 2 ** bits : 0;
    return Array.from({ length: N }, (_, i) => { const p = -360 * d * u0 * i; return q ? Math.round(p / q) * q : p; });
  }
  const weights = (w, ph) => ({ re: w.map((a, i) => a * Math.cos(ph[i] * RAD)), im: w.map((a, i) => a * Math.sin(ph[i] * RAD)) });
  function af(w, d, u) { // |array factor|^2 on one axis, by Horner's rule; w = complex weights, d in wavelengths
    const a = 2 * Math.PI * d * u, c = Math.cos(a), s = Math.sin(a); let re = 0, im = 0;
    for (let i = w.re.length - 1; i >= 0; i--) { const t = re * c - im * s + w.re[i]; im = re * s + im * c + w.im[i]; re = t; }
    return re * re + im * im;
  }
  const ELEM = { iso: () => 1, cos: c => c > 0 ? c : 0, patch: c => c > 0 ? Math.pow(c, 1.5) : 0 }; // power against cos(theta)
  /* p: {nx, ny, dx, dy (wavelengths at f0), th, ph (degrees), taper, sll, bits, elem, r = f/f0} */
  function array(p) {
    const r = p.r || 1, u0 = Math.sin(p.th * RAD) * Math.cos(p.ph * RAD), v0 = Math.sin(p.th * RAD) * Math.sin(p.ph * RAD), E = ELEM[p.elem];
    const wx = taper(p.taper, p.nx, p.sll), wy = taper(p.taper, p.ny, p.sll), px = phases(p.nx, p.dx, u0, p.bits), py = phases(p.ny, p.dy, v0, p.bits);
    const cx = weights(wx, px), cy = weights(wy, py);
    const P = (th, ph) => { const s = Math.sin(th), e = E(Math.cos(th)); return e && e * af(cx, p.dx * r, s * Math.cos(ph)) * (p.ny > 1 ? af(cy, p.dy * r, s * Math.sin(ph)) : 1); };
    // directivity from the total radiated power
    const nt = Math.min(240, Math.round(60 + 10 * Math.max(p.nx * p.dx, p.ny * p.dy))), np = 2 * nt, span = p.elem === "iso" ? Math.PI : Math.PI / 2; let sum = 0;
    for (let i = 0; i < nt; i++) { const t = (i + 0.5) * span / nt, s = Math.sin(t); for (let j = 0; j < np; j++) sum += P(t, (j + 0.5) * 2 * Math.PI / np) * s; }
    const k = 4 * Math.PI / (sum * span / nt * 2 * Math.PI / np);
    return { wx, wy, px, py, u0, v0, gain: (th, ph) => P(th, ph) * k };
  }
  /* gain in dBi from -90 to 90 degrees in the plane phi */
  function cut(a, ph, step) {
    const x = [], y = [], st = step || 0.1, n = Math.round(180 / st);
    for (let i = 0; i <= n; i++) { const d = -90 + i * st; x.push(d); y.push(10 * Math.log10(Math.max(a.gain(Math.abs(d) * RAD, (d < 0 ? 180 + ph : ph) * RAD), 1e-9))); }
    return { x, y };
  }
  /* peak near one angle, -3 dB beamwidth and highest sidelobe of a cut */
  function measure(c, near) {
    const { x, y } = c, N = x.length; let m = -1;
    for (let i = 0; i < N; i++) if (Math.abs(x[i] - near) < 12 && (m < 0 || y[i] > y[m])) m = i;
    const lim = y[m] - 3.0103; let a = m, b = m;
    while (a > 0 && y[a] > lim) a--; while (b < N - 1 && y[b] > lim) b++;
    const e = (i, j) => x[i] + (x[j] - x[i]) * (lim - y[i]) / (y[j] - y[i]), bw = y[a] > lim || y[b] > lim ? NaN : e(b - 1, b) - e(a, a + 1);
    let l = a, r = b; while (l > 0 && y[l - 1] <= y[l]) l--; while (r < N - 1 && y[r + 1] <= y[r]) r++;
    let s = -Infinity, at = NaN; for (let i = 0; i < N; i++) if ((i < l || i > r) && y[i] > s) { s = y[i]; at = x[i]; }
    return { peak: y[m], at: x[m], bw, sll: s - y[m], sllAt: at };
  }
  /* grating lobe angles on one axis, and the largest scan angle with no grating lobe */
  function grating(d, u0) {
    const o = [], n = Math.ceil(2 * d + 1);
    for (let k = -n; k <= n; k++) { const u = u0 + k / d; if (k && Math.abs(u) <= 1 + 1e-9) o.push(Math.asin(Math.max(-1, Math.min(1, u))) / RAD); }
    return o;
  }
  const maxScan = d => d <= 0.5 ? 90 : d >= 1 ? 0 : Math.asin(1 / d - 1) / RAD;
  /* ---- arrays with free element positions ---- */
  function j0(x) { // Bessel function, rational approximation (Hart), error below 1e-7
    const a = Math.abs(x);
    if (a < 8) {
      const y = x * x;
      return (57568490574 + y * (-13362590354 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 - y * 184.9052456))))) / (57568490411 + y * (1029532985 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y)))));
    }
    const z = 8 / a, y = z * z, t = a - 0.785398164;
    return Math.sqrt(0.636619772 / a) * (Math.cos(t) * (1 + y * (-0.1098628627e-2 + y * (0.2734510407e-4 + y * (-0.2073370639e-5 + y * 0.2093887211e-6)))) - z * Math.sin(t) * (-0.1562499995e-1 + y * (0.1430488765e-3 + y * (-0.6911147651e-5 + y * (0.7621095161e-6 - y * 0.934935152e-7)))));
  }
  /* radiated power shared by two elements at a distance of rho wavelengths, from a table */
  const TAB = {}, ST = 0.01;
  function shared(elem, max) {
    const t = TAB[elem] || (TAB[elem] = []), span = elem === "iso" ? Math.PI : Math.PI / 2;
    if (t.length * ST < max + 2 * ST) for (let i = t.length; i * ST < max + 3 * ST; i++) {
      const n = Math.round((120 + 5 * i * ST) * span / Math.PI * 2), dt = span / n; let q = 0; for (let j = 0; j < n; j++) { const a = (j + 0.5) * dt, s = Math.sin(a); q += ELEM[elem](Math.cos(a)) * j0(2 * Math.PI * i * ST * s) * s; }
      t.push(q * dt * 2 * Math.PI);
    }
    return rho => { const x = rho / ST, i = Math.floor(x); return t[i] + (x - i) * (t[i + 1] - t[i]); };
  }
  /* element positions in wavelengths, centre at 0. n = elements (ring, spiral), m = rings (rings, hex), d = spacing */
  function layout(kind, n, m, d) {
    const o = [], P2 = 2 * Math.PI;
    if (kind === "ring") { const R = d / (2 * Math.sin(Math.PI / n)); for (let i = 0; i < n; i++) o.push([R * Math.cos(P2 * i / n), R * Math.sin(P2 * i / n)]); }
    else if (kind === "rings") { o.push([0, 0]); for (let k = 1; k <= m; k++) for (let i = 0; i < 6 * k; i++) o.push([k * d * Math.cos(P2 * i / (6 * k)), k * d * Math.sin(P2 * i / (6 * k))]); }
    else if (kind === "hex") { for (let b = -m; b <= m; b++) for (let a = -m; a <= m; a++) if (Math.abs(a + b) <= m) o.push([(a + b / 2) * d, b * d * Math.sqrt(3) / 2]); }
    else { // sunflower spiral, scaled so that the two nearest elements have the spacing d
      for (let i = 0; i < n; i++) { const r = Math.sqrt(i + 0.5), a = i * Math.PI * (3 - Math.sqrt(5)); o.push([r * Math.cos(a), r * Math.sin(a)]); }
      const k = d / nearest(o); o.forEach(e => { e[0] *= k; e[1] *= k; });
    }
    return o;
  }
  function nearest(o) { let q = Infinity; for (let i = 0; i < o.length; i++) for (let j = 0; j < i; j++) q = Math.min(q, Math.hypot(o[i][0] - o[j][0], o[i][1] - o[j][1])); return q; }
  function widest(o) { let q = 0; for (let i = 0; i < o.length; i++) for (let j = 0; j < i; j++) q = Math.max(q, Math.hypot(o[i][0] - o[j][0], o[i][1] - o[j][1])); return q; }
  /* amplitude from the centre to the edge: parabola, edge = level at the edge in dB, positive */
  function radial(o, edge) { const R = Math.max(...o.map(e => Math.hypot(e[0], e[1]))) || 1, c = 10 ** (-edge / 20); return o.map(e => c + (1 - c) * (1 - (e[0] ** 2 + e[1] ** 2) / (R * R))); }
  /* p: {xy: [[x, y]] in wavelengths at f0, w: amplitudes, add: extra phase in degrees, th, ph, bits, elem, r = f/f0} */
  function free(p) {
    const r = p.r || 1, u0 = Math.sin(p.th * RAD) * Math.cos(p.ph * RAD), v0 = Math.sin(p.th * RAD) * Math.sin(p.ph * RAD), E = ELEM[p.elem], q = p.bits ? 360 / 2 ** p.bits : 0, N = p.xy.length;
    const pz = p.xy.map(([x, y], i) => { const a = -360 * (x * u0 + y * v0) + (p.add ? p.add[i] : 0); return q ? Math.round(a / q) * q : a; }), c = weights(p.w, pz), size = widest(p.xy);
    const X = p.xy.map(e => 2 * Math.PI * r * e[0]), Y = p.xy.map(e => 2 * Math.PI * r * e[1]);
    const F = (u, v) => { let re = 0, im = 0; for (let i = 0; i < N; i++) { const a = X[i] * u + Y[i] * v, C = Math.cos(a), S = Math.sin(a); re += c.re[i] * C - c.im[i] * S; im += c.re[i] * S + c.im[i] * C; } return re * re + im * im; };
    const K = shared(p.elem, size * r); let sum = 0;
    for (let i = 0; i < N; i++) { sum += (c.re[i] ** 2 + c.im[i] ** 2) * K(0); for (let j = 0; j < i; j++) sum += 2 * (c.re[i] * c.re[j] + c.im[i] * c.im[j]) * K(r * Math.hypot(p.xy[i][0] - p.xy[j][0], p.xy[i][1] - p.xy[j][1])); }
    const k = 4 * Math.PI / sum;
    return { w: p.w, pz, u0, v0, size, F, r, X, Y, c, gain: (th, ph) => { const s = Math.sin(th), e = E(Math.cos(th)); return e && k * e * F(s * Math.cos(ph), s * Math.sin(ph)); } };
  }
  /* strongest lobe of the array factor away from the beam, in all visible directions: {db, th, ph} */
  function otherLobe(a) {
    const L = Math.max(a.size * a.r, 0.5), n = Math.min(120, Math.max(20, Math.ceil(5 * L))), st = 1 / n, M = 2 * n + 1, N = a.X.length, g = new Float64Array(M * M).fill(-1), T = A => A.map(x => Array.from({ length: M }, (_, i) => [Math.cos(x * (i - n) * st), Math.sin(x * (i - n) * st)]));
    const tx = T(a.X), ty = T(a.Y), b0 = a.u0 / a.r, b1 = a.v0 / a.r, ref = a.F(b0, b1);
    for (let j = 0; j < M; j++) {
      const wr = ty.map((t, e) => a.c.re[e] * t[j][0] - a.c.im[e] * t[j][1]), wi = ty.map((t, e) => a.c.re[e] * t[j][1] + a.c.im[e] * t[j][0]);
      for (let i = 0; i < M; i++) if (((i - n) ** 2 + (j - n) ** 2) * st * st <= 1 + 1e-9) { let re = 0, im = 0; for (let e = 0; e < N; e++) { const t = tx[e][i]; re += wr[e] * t[0] - wi[e] * t[1]; im += wr[e] * t[1] + wi[e] * t[0]; } g[j * M + i] = re * re + im * im; }
    }
    const top = [];
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const v = g[j * M + i]; if (v < 0) continue; let ok = true;
      for (let y = Math.max(0, j - 1); ok && y <= Math.min(M - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(M - 1, i + 1); x++) if (g[y * M + x] > v) { ok = false; break; }
      if (ok) top.push([v, (i - n) * st, (j - n) * st]);
    }
    let best = null;
    for (const t of top.sort((x, y) => y[0] - x[0]).slice(0, 12)) { // climb to the exact top of each lobe
      let [v, u, w] = t, h = st / 2;
      while (h > 1e-4) { let up = false; for (const [x, y] of [[h, 0], [-h, 0], [0, h], [0, -h]]) if ((u + x) ** 2 + (w + y) ** 2 <= 1) { const z = a.F(u + x, w + y); if (z > v) { v = z; u += x; w += y; up = true; break; } } if (!up) h /= 2; }
      if (Math.hypot(u - b0, w - b1) > 0.4 / L && (!best || v > best[0])) best = [v, u, w];
    }
    return best && { db: 10 * Math.log10(best[0] / ref), th: Math.asin(Math.min(1, Math.hypot(best[1], best[2]))) / RAD, ph: (Math.atan2(best[2], best[1]) / RAD + 360) % 360 };
  }
  /* text with one element in each line, "x, y, amplitude, phase"; the last two are optional. Returns {xy, w, add} or {error} */
  function parse(text, max) {
    const xy = [], w = [], add = [], L = text.split(/[\n;]/);
    for (let i = 0; i < L.length; i++) {
      const t = L[i].trim().replace(/−/g, "-"); if (!t || t[0] === "#") continue;
      const v = t.split(/[\s,]+/).filter(Boolean).map(Number);
      if (v.length < 2 || v.length > 4 || v.some(x => !isFinite(x))) return { error: `Line ${i + 1} is not correct. Write x, y, amplitude, phase.` };
      if (Math.abs(v[0]) > 20 || Math.abs(v[1]) > 20) return { error: `Line ${i + 1}: x and y must be between −20 and 20 wavelengths.` };
      if (v.length > 2 && !(v[2] >= 0 && v[2] <= 1000)) return { error: `Line ${i + 1}: the amplitude must be between 0 and 1000.` };
      if (xy.some(e => Math.hypot(e[0] - v[0], e[1] - v[1]) < 0.01)) return { error: `Line ${i + 1}: an element is already at this position.` };
      xy.push([v[0], v[1]]); w.push(v.length > 2 ? v[2] : 1); add.push(v[3] || 0);
      if (xy.length > max) return { error: `The maximum is ${max} elements.` };
    }
    const m = Math.max(...w);
    return !xy.length || !(m > 0) ? { error: "Write at least one element with an amplitude above 0." } : { xy, w: w.map(x => x / m), add };
  }
  g.E101Arr = { taper, phases, array, cut, measure, grating, maxScan, j0, layout, nearest, widest, radial, free, otherLobe, parse };
})(globalThis);
