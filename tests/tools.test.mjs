// Checks the calculator engines in public/tools/assets against exact theory and published designs.
// Run: npm run test:tools
import test from "node:test";
import assert from "node:assert/strict";

for (const f of ["field", "sipi", "rf", "antenna"]) await import(`../public/tools/assets/${f}.js`);
const { E101Field: F, E101SIPI: S, E101RF: R, E101Ant: A } = globalThis;
const near = (a, b, rel, what) => assert.ok(Math.abs(a / b - 1) <= rel, `${what || ""} got ${a}, expected ${b}`);
const K = k => { let a = 1, b = Math.sqrt(1 - k * k); for (let i = 0; i < 30; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return Math.PI / 2 / a; };

test("field solver agrees with exact stripline theory", () => {
  for (const w of [0.2, 0.5, 1, 2]) {
    const k = 1 / Math.cosh(Math.PI * w / 2), z = F.ETA0 / 4 * K(k) / K(Math.tanh(Math.PI * w / 2));
    near(F.modeLine({ type: "sl", w, h: 0.4999, t: 2e-4, b: 1, er: 1 }, "even").z0, z, 0.003, `w ${w}`);
  }
});
test("field solver agrees with exact coupled stripline theory", () => {
  const p = Math.PI / 2, w = 0.5, s = 0.2, z = k => F.ETA0 / 4 * K(Math.sqrt(1 - k * k)) / K(k);
  const r = F.pair({ type: "sl", w, h: 0.4999, t: 2e-4, b: 1, er: 1, gap: s });
  near(r.e.z0, z(Math.tanh(p * w) * Math.tanh(p * (w + s))), 0.003, "even");
  near(r.o.z0, z(Math.tanh(p * w) / Math.tanh(p * (w + s))), 0.003, "odd");
});
test("closed-form microstrip agrees with the field solver", () => {
  for (const [w, h, er] of [[0.5, 1, 4.4], [1.9, 1, 4.4], [5, 1, 2.2], [0.95, 1, 9.8]]) {
    const a = F.statics(w, h, 0.001, er), b = F.modeLine({ type: "ms", w, h, t: 0.001, er }, "even");
    near(a.z0, b.z0, 0.005); near(a.ee, b.ee, 0.005);
  }
});
test("microstrip loss stays positive for wide traces, and synthesis inverts analysis", () => {
  const p = { h: 0.508, t: 0.035, er: 3.38, tand: 0.0027, f: 10, sigma: 5.8e7 };
  for (const u of [0.2, 1, 4, 8, 15]) assert.ok(F.microstrip({ ...p, w: u * p.h }).ac > 0, `W/h ${u}`);
  near(F.microstrip({ ...p, w: F.synth(50, p) }).z0, 50, 1e-6);
});
test("open line rings to the lattice-diagram value", () => {
  const line = { L: 50 * 6e-9, C: 6e-9 / 50, rdc: 0, rac: 0, tan: 0 };
  near(1 + S.step(line, { len: 0.15, rs: 10, cs: 0, rl: Infinity, cl: 0 }, 1, 5e-11).over, 2 * 50 / 60, 0.01);
  near(S.step(line, { len: 0.15, rs: 50, cs: 0, rl: Infinity, cl: 0 }, 1, 1e-10).over + 1, 1, 0.001);
  const e = S.eye(line, { len: 0.15, rs: 50, cs: 0, rl: 50, cl: 0 }, 1, 2e-11, 5e9);
  near(e.height, 0.5, 0.001); near(e.width, 1, 0.02);
});
test("capacitor impedance at resonance is its ESR, and IPC-2221 width is 11.8 mil for 1 A", () => {
  const p = { rv: 1e6, lv: 0, cp: 0, caps: [{ c: 1e-6, esr: 0.01, esl: 1e-9, n: 1 }] };
  near(S.pdnZ(1 / (2 * Math.PI * Math.sqrt(1e-15)), p), 0.01, 1e-3);
  near(S.ipcArea(1, 10, false) / 1.378, 11.8, 0.01);
});
test("filter prototypes agree with published tables", () => {
  R.proto("chebyshev", 3, 0.5).slice(1, 4).forEach((g, i) => near(g, [1.5963, 1.0967, 1.5963][i], 1e-3));
  near(R.proto("chebyshev", 4, 0.5)[5], 1.9841, 1e-3);
  for (let N = 1; N <= 10; N++) for (const k of ["butterworth", "bessel"]) assert.ok(Math.abs(R.protoS21(R.proto(k, N, 0), 1) + 3.0103) < 0.01, `${k} ${N}`);
});
test("every filter type reaches the ripple level at its band edge", () => {
  const c = Math.sqrt(1e18 + 1e16);
  for (const [type, f] of [["LP", 1e9], ["HP", 1e9], ["BP", c + 1e8], ["BS", c + 1e8]]) for (const first of ["series", "shunt"]) {
    const d = R.design({ type, kind: "chebyshev", N: 4, ripple: 0.5, f0: 1e9, bw: 2e8, r0: 50, first });
    near(-20 * Math.log10(R.abs(R.sparam(d, f).s21)), 0.5, 0.01, type);
  }
});
test("every matching network gives zero reflection", () => {
  for (const [r, x] of [[23, 11.5], [200, -100], [10, 0], [50, 50], [75, 0], [5, 200]])
    for (const n of [...R.lnet(r, x, 50, 1e9), ...R.three(r, x, 50, 1e9, 4, true), ...R.three(r, x, 50, 1e9, 4, false), ...R.stub(r, x, 50, "open"), ...R.stub(r, x, 50, "short")])
      assert.ok(R.abs(R.gamma(R.zin(n, r, x, 1e9, 1e9, 50), 50)) < 1e-9, `${n.name} ${r} ${x}`);
});
test("antennas agree with published designs", () => {
  const l = 1, f = A.C0, dbi = A.db;
  const d = A.dipole(f, 0.5 * l, 1e-5 * l); near(d.R, 75, 0.06); near(dbi(d.gain(Math.PI / 2, 0)), 2.15, 0.02);
  const p = A.patch({ f: 10e9, er: 2.2, h: 1.588e-3, tand: 0 }); near(p.W, 11.86e-3, 0.003); near(p.L, 9.06e-3, 0.003); near(p.Redge, 228.3, 0.02); // Balanis, example 14.1
  const y = { refl: 0.482, dir: [0.428, 0.42, 0.42, 0.428], sr: 0.2, sd: 0.25, r: 0.00425 }; y.driven = A.tuneDriven(f, y);
  assert.ok(Math.abs(dbi(A.front(A.yagi(f, y))) - 12.35) < 0.5); // NBS Technical Note 688, 6 elements
  const h = A.hornDims(11e9, 10 ** 2.26, 0.02286, 0.01016), q = A.horn(11e9, 0.02286, 0.01016, h.A, h.B, h.P);
  assert.ok(Math.abs(dbi(q.D) - 22.6) < 0.2);
  assert.ok(Math.abs(A.dish(12e9, 0.6, 5, 0.03, 0, 1).sll + 17.6) < 0.1); // uniform aperture
});
