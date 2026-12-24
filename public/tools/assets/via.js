/* Electronics 101: plated via in a printed circuit board. Lengths in mm, L in H, C in F. */
(function (g) {
  "use strict";
  const MU0 = 4e-7 * Math.PI, C0 = 299792458, RHO = 1.724e-8, LORENZ = 2.44e-8;
  /* p: {d: finished hole, plate, pad, anti, h: board thickness, len: length that the signal uses, er,
         nret: return vias, sret: their distance, z0, tr (s), i (A), dt (temperature rise)} */
  function via(p) {
    const D = p.d + 2 * p.plate, a = D / 2, H = p.h / 1000, n = p.nret, s = p.sret;
    const Lself = MU0 / (2 * Math.PI) * H * (Math.log(4 * p.h / D) + 1); // Johnson and Graham
    // return vias on a circle: a cage line. One return via is the usual two-wire line.
    const L = n ? MU0 / (2 * Math.PI) * H * (n === 1 ? 2 * Math.acosh(s / D) : Math.log(s / a) + Math.log(s / (n * a)) / n) : Lself;
    const C = 1.41e-12 * p.er * (p.h / 25.4) * p.pad / (p.anti - p.pad); // Johnson and Graham
    const z = Math.sqrt(L / C), t = Math.sqrt(L * C), stub = Math.max(0, p.h - p.len);
    const A = Math.PI / 4 * (D * D - p.d * p.d), Rm = RHO * (1 + 0.00393 * p.dt) / (A * 1e-6); // ohm per metre
    const imax = 0.024 * p.dt ** 0.44 * (A / 6.4516e-4) ** 0.725, R = Rm * p.len / 1000; // IPC-2221, inner layer
    return {
      D, L, Lself, C, z, t, stub, A, R, imax, drop: p.i * R, count: Math.max(1, Math.ceil(p.i / imax - 1e-9)), aspect: p.h / p.d,
      fn: stub > 0 ? C0 / (4 * stub / 1000 * Math.sqrt(p.er)) : Infinity,
      refl: (z - p.z0) / (z + p.z0) * Math.min(1, 2 * t * p.len / p.h / p.tr),
      rth: RHO * H / (A * 1e-6) / (LORENZ * 293) // Wiedemann-Franz law, K/W
    };
  }
  /* transmission in dB past an open stub on a matched line; z = impedance of the stub, stub in mm */
  function stubLoss(f, stub, er, z, z0) {
    if (!(stub > 0)) return 0;
    const b = Math.tan(2 * Math.PI * f * stub / 1000 * Math.sqrt(er) / C0) / z * z0; return -10 * Math.log10(1 + b * b / 4);
  }
  g.E101Via = { via, stubLoss };
})(globalThis);
