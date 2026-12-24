/* Electronics 101: receiver cascade, radio link budget and radar range. Powers in dBm, gains in dB. */
(function (g) {
  "use strict";
  const KB = 1.380649e-23, C0 = 299792458, lin = d => 10 ** (d / 10), dB = x => 10 * Math.log10(x);
  const noise = (bw, T) => dB(KB * (T || 290) * bw * 1e3); // kTB in dBm

  /* st: [{g, nf, oip3, op1}], dB and dBm at the output of each stage; null = ideal.
     Friis for the noise. IP3 and P1dB use the worst case, in which all distortion adds in phase. */
  function cascade(st, o) {
    let G = 1, F = 1, i3 = 0, p1 = 0;
    const src = KB * o.temp * o.bw * 1e3, out = [], add = [], im = [];
    for (const s of st) {
      const gl = lin(s.g), a = (lin(s.nf) - 1) / G; add.push(a); F += a; G *= gl;
      const q = s.oip3 != null ? G / lin(s.oip3) : 0; im.push(q); i3 += q;
      if (s.op1 != null) p1 += G / lin(s.op1);
      out.push({ g: dB(G), nf: dB(F), iip3: i3 ? -dB(i3) : Infinity, ip1: p1 ? -dB(p1) : Infinity, sig: o.pin + dB(G), noise: dB((src + (F - 1) * KB * 290 * o.bw * 1e3) * G) });
    }
    const e = out[out.length - 1], tot = add.reduce((a, b) => a + b, 0), floor = e.noise - e.g;
    return { stages: out, gain: e.g, nf: e.nf, te: 290 * (F - 1), iip3: e.iip3, oip3: e.iip3 + e.g, ip1: e.ip1, floor, mds: floor + o.snr, snr: o.pin - floor, sfdr: 2 / 3 * (e.iip3 - floor), noiseShare: add.map(a => tot ? a / tot : 0), imShare: im.map(a => i3 ? a / i3 : 0), ktb: noise(o.bw, 290) };
  }

  /* path loss in dB; d in m, f in Hz */
  const fspl = (d, f) => 20 * Math.log10(4 * Math.PI * d * f / C0);
  function pathLoss(o, d) {
    let L = fspl(d, o.f);
    if (o.model === "two") { // direct ray and a ray from flat ground with reflection -1
      const a = Math.hypot(d, o.ht - o.hr), b = Math.hypot(d, o.ht + o.hr), p = 2 * Math.PI * o.f / C0 * (4 * o.ht * o.hr / (a + b));
      const s = Math.sin(p / 2), re = 1 / a - 1 / b + 2 * s * s / b, im = Math.sin(p) / b;
      L = -20 * Math.log10(Math.max(C0 / (4 * Math.PI * o.f) * Math.hypot(re, im), 1e-30));
    } else if (o.model === "log") L = fspl(o.d0, o.f) + 10 * o.n * Math.log10(Math.max(d, o.d0) / o.d0);
    return L + (o.att || 0) * d / 1000;
  }
  const breakpoint = o => 4 * o.ht * o.hr * o.f / C0;
  function link(o) {
    const L = pathLoss(o, o.d), eirp = o.pt - o.lt + o.gt, base = eirp + o.gr - o.lr - o.lm, pr = base - L;
    const n = noise(o.bw, 290) + o.nf, sens = o.sens != null ? o.sens : n + o.snr, need = sens + o.fade;
    // the largest distance with enough power: search inwards, because the two-ray loss is not monotonic
    const ok = d => base - pathLoss(o, d) >= need; let max = 0;
    for (let x = 12; x >= 0; x -= 0.01) if (ok(10 ** x)) { let lo = 10 ** x, hi = 10 ** (x + 0.01); for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } max = lo; break; }
    return { L, eirp, pr, noise: n, sens, margin: pr - sens, snr: pr - n, max, base, cap: o.bw * Math.log2(1 + lin(pr - n)), fresnel: Math.sqrt(C0 / o.f * o.d) / 2 };
  }
  /* monostatic pulse radar; pt W, gains dB, rcs m2, tau s, prf Hz, n = pulses added coherently, pc = compression gain dB */
  function radar(o) {
    const lam = C0 / o.f, k = o.pt * lin(2 * o.g) * lam ** 2 * o.rcs / ((4 * Math.PI) ** 3 * lin(o.loss)), N = KB * 290 * o.bw * lin(o.nf);
    const gi = lin(o.pc || 0) * o.n;
    return {
      lam, noise: dB(N * 1e3), rmax: (k * gi / (N * lin(o.snr))) ** 0.25, snr: r => dB(k * gi / (N * r ** 4)), pr: r => dB(k / r ** 4 * 1e3),
      res: C0 / (2 * o.bw), runamb: C0 / (2 * o.prf), vunamb: lam * o.prf / 4, blind: C0 * o.tau / 2, duty: o.tau * o.prf, dwell: o.n / o.prf, dv: lam * o.prf / (2 * o.n)
    };
  }
  g.E101Sys = { KB, C0, lin, dB, noise, cascade, fspl, pathLoss, breakpoint, link, radar };
})(globalThis);
