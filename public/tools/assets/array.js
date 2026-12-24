/* Electronics 101: linear and planar phased arrays. Broadside is z. The elements are in the x-y plane. */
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
  g.E101Arr = { taper, phases, array, cut, measure, grating, maxScan };
})(globalThis);
