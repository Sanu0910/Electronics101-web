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

for (const f of ["touchstone", "system", "coupler", "via", "array"]) await import(`../public/tools/assets/${f}.js`);
const { E101TS: T, E101Sys: Y, E101Cpl: C, E101Via: V, E101Arr: P } = globalThis;

test("Touchstone files: formats, port order, wrapped lines, noise data and errors", () => {
  const a = T.parse("! note\n# MHZ S DB R 75\n100 -20 0 -3 90 -40 0 -10 180\n200 -20 0 -3 45 -40 0 -10 180\n50 1 0.5 20 0.3\n", "x.s2p");
  assert.equal(a.f[1], 200e6); assert.equal(a.z0, 75); assert.equal(a.f.length, 2); assert.equal(a.notes.length, 1);
  near(T.db(T.col(a, 2, 1)[0]), -3, 1e-9, "S21"); near(T.db(T.col(a, 1, 2)[0]), -40, 1e-9, "S12");
  const row = "1 0 2 0 3 0\n4 0 5 0 6 0\n7 0 8 0 9 0\n", b = T.parse("# GHz S RI R 50\n1 " + row + "2 " + row, "y.s3p");
  assert.equal(T.col(b, 2, 3)[1][0], 6);
  const v2 = T.parse("[Version] 2.0\n# Hz S RI\n[Number of Ports] 2\n[Two-Port Data Order] 12_21\n[Reference] 50 50\n[Network Data]\n1 0 0 .1 0 .9 0 0 0\n2 0 0 .1 0 .9 0 0 0\n[End]\n", "z.ts");
  assert.equal(T.col(v2, 2, 1)[0][0], 0.9);
  assert.throws(() => T.parse("# GHz Z RI R 50\n1 1 1\n", "a.s1p"), /Z-parameters/); assert.throws(() => T.parse("hello", "a.s1p"));
  for (const d of [a, b]) { const c = T.parse(T.write(d), d.name).s.flat(); d.s.flat().forEach((v, i) => assert.ok(Math.hypot(v[0] - c[i][0], v[1] - c[i][1]) < 1e-7)); }
});
test("renormalisation, passivity, group delay and TDR of known lines", () => {
  const fs = Array.from({ length: 1001 }, (_, i) => 10e6 + i * 20e6);
  const d = T.lines([{ z: 75, len: 0.05, ee: 4, dbm: 0 }], fs, 50), r = T.renorm(d, 75);
  assert.ok(r.s.every(m => R.abs(m[0]) < 1e-9)); near(R.abs(r.s[100][1]), 1, 1e-9);
  near(T.checks(d).gain, 1, 1e-3); assert.ok(T.checks(d).rec < 1e-9);
  near(T.groupDelay(r.f, T.col(r, 2, 1))[300], 0.05 * 2 / 299792458, 1e-4);
  const q = T.tdr(fs, T.col(T.lines([{ z: 50, len: 0.04, ee: 4, dbm: 0 }, { z: 40, len: 0.04, ee: 4, dbm: 0 }], fs, 50), 1, 1), 50);
  const z = t => q.z[q.t.findIndex(x => x >= t)], one = 2 * 0.04 * 2 / 299792458;
  near(z(one / 2), 50, 0.01, "first section"); near(z(1.5 * one), 40, 0.01, "second section");
});
test("cascade agrees with the Friis equation and the IP3 equation", () => {
  const s = [{ g: 15, nf: 1, oip3: 20, op1: 10 }, { g: -7, nf: 7, oip3: 10, op1: 0 }, { g: 20, nf: 4, oip3: 30, op1: 20 }], r = Y.cascade(s, { bw: 1e6, temp: 290, snr: 10, pin: -60 }), l = Y.lin;
  near(r.gain, 28, 1e-9); near(r.nf, Y.dB(l(1) + (l(7) - 1) / l(15) + (l(4) - 1) / l(8)), 1e-9);
  near(r.iip3, -Y.dB(1 / l(5) + l(15) / l(17) + l(8) / l(10)), 1e-9); near(r.ktb, -113.975, 1e-4); near(r.snr, -60 - r.ktb - r.nf, 1e-9);
  near(r.imShare.reduce((a, b) => a + b), 1, 1e-9); near(r.noiseShare.reduce((a, b) => a + b), 1, 1e-9);
});
test("link budget and radar equation", () => {
  near(Y.fspl(1000, 2.4e9), 100.05, 1e-3);
  const o = { f: 2.4e9, d: 1000, pt: 20, lt: 1, gt: 5, gr: 5, lr: 1, lm: 0, bw: 20e6, nf: 6, snr: 10, fade: 0, model: "free" }, r = Y.link(o);
  near(r.pr, 28 - r.L, 1e-9); assert.ok(Math.abs(Y.link({ ...o, d: r.max }).margin) < 1e-6);
  near(Y.pathLoss({ ...o, model: "two", ht: 10, hr: 2 }, 5e4), 40 * Math.log10(5e4) - 20 * Math.log10(20), 0.001, "two-ray far field");
  const q = { f: 1e10, pt: 1e5, g: 35, rcs: 1, bw: 1e6, nf: 5, loss: 5, snr: 13, n: 1, prf: 1000, tau: 1e-6 }, a = Y.radar(q);
  near(a.snr(a.rmax), 13, 1e-9); near(Y.radar({ ...q, pt: 16e5 }).rmax / a.rmax, 2, 1e-9); near(a.res, 149.9, 1e-3);
});
test("dividers and couplers: match, split and isolation at the centre frequency", () => {
  for (const k of [0, 3, -2]) for (const t of ["wilkinson", "branch", "ratrace"]) {
    const n = C.design(t, 50, k), v = C.sparam(n, 50, 1, 0).map(x => R.abs(x) ** 2), r = 10 ** (k / 10), w = `${t} ${k} dB`;
    assert.ok(v[0] < 1e-9, w + " match"); near(v[1], r / (1 + r), 1e-5, w + " port 2"); near(v[2], 1 / (1 + r), 1e-5, w + " port 3");
    if (t !== "wilkinson") assert.ok(v[3] < 1e-9, w + " isolation");
    else { const q = C.sparam(n, 50, 1, 1); assert.ok(R.abs(q[1]) < 1e-5 && R.abs(q[2]) < 1e-5, w + " output match and isolation"); }
  }
  const W = C.design("wilkinson", 50, 0); near(W.lines[0].z, 70.71, 1e-4); near(W.res[0].r, 100, 1e-9);
});
test("via agrees with the Johnson and Graham equations", () => {
  const i = 25.4, v = V.via({ d: 0.016 * i, plate: 0, pad: 0.028 * i, anti: 0.060 * i, len: 1, h: 0.063 * i, er: 4.4, nret: 0, sret: 1, z0: 50, tr: 1e-10, i: 1, dt: 10 });
  near(v.L, 5.08e-9 * 0.063 * (Math.log(4 * 0.063 / 0.016) + 1), 0.001, "L"); near(v.C, 1.41e-12 * 4.4 * 0.063 * 0.028 / 0.032, 1e-6, "C");
  near(V.stubLoss(1e9, 299.792458 / 8, 1, 50, 50), -10 * Math.log10(1.25), 1e-6);
});
test("arrays: directivity, beamwidth, tapers, scan and grating lobes", () => {
  const p = { nx: 8, ny: 1, dx: 0.5, dy: 0.5, th: 0, ph: 0, taper: "uniform", sll: 25, bits: 0, elem: "iso" }, M = (q, t) => { const a = P.array({ ...p, ...q }); return { ...P.measure(P.cut(a, 0), t || 0), g: a.gain(0, 0) }; };
  const a = M({}); near(a.g, 8, 0.003, "directivity of 8 elements at half a wavelength"); near(a.bw, 12.8, 0.01, "beamwidth"); near(a.sll, -12.8, 0.01, "sidelobe");
  near(M({ nx: 16, taper: "cheb", sll: 30 }).sll, -30, 0.005, "Chebyshev"); near(M({ nx: 15, taper: "cheb", sll: 30 }).sll, -30, 0.005, "Chebyshev, odd");
  near(M({ nx: 32, taper: "taylor", sll: 30 }).sll, -30, 0.05, "Taylor"); near(M({ nx: 16, th: 30 }, 30).at, 30, 0.01, "scan");
  near(P.maxScan(0.6), 41.81, 1e-3); near(P.grating(1, 0.5)[0], -30, 1e-6);
});
test("arrays with free positions: directivity, ring, hexagonal and spiral layouts", () => {
  const ones = o => o.map(() => 1), base = { th: 0, ph: 0, bits: 0, elem: "iso" };
  assert.ok(Math.abs(P.j0(2.404825558)) < 1e-6 && Math.abs(P.j0(10) + 0.2459357645) < 1e-6);
  // the same grid as the planar engine, steered, with each element pattern, at a second frequency, and with phase bits
  const grid = []; for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) grid.push([(i - 3.5) * 0.6, (j - 2.5) * 0.6]);
  for (const q of [{ elem: "iso" }, { elem: "cos" }, { elem: "patch" }, { elem: "patch", r: 1.1 }]) {
    const a = P.array({ nx: 8, ny: 6, dx: 0.6, dy: 0.6, th: 25, ph: 40, taper: "uniform", bits: 0, ...q }), b = P.free({ ...base, xy: grid, w: ones(grid), th: 25, ph: 40, ...q });
    for (const [t, f] of [[25, 40], [10, 200], [60, 90]]) near(b.gain(t * Math.PI / 180, f * Math.PI / 180), a.gain(t * Math.PI / 180, f * Math.PI / 180), 0.01, `${q.elem} ${t}`);
  }
  // two isotropic elements: D = 2 / (1 + sin(kd)/kd)
  for (const d of [0.25, 0.7]) { const k = 2 * Math.PI * d; near(P.free({ ...base, xy: [[-d / 2, 0], [d / 2, 0]], w: [1, 1] }).gain(0, 0), 2 / (1 + Math.sin(k) / k), 1e-3); }
  // ring: the pattern is J0(k R sin t)^2, with a first sidelobe of -7.9 dB
  const ring = P.layout("ring", 40, 0, 0.5), R = Math.hypot(...ring[0]), a = P.free({ ...base, xy: ring, w: ones(ring) });
  near(P.nearest(ring), 0.5, 1e-9); for (const t of [0.05, 0.13, 0.3]) near(Math.sqrt(a.gain(t, 0.3) / a.gain(0, 0)), Math.abs(P.j0(2 * Math.PI * R * Math.sin(t))), 1e-3);
  assert.ok(Math.abs(P.measure(P.cut(a, 0), 0).sll + 7.9) < 0.05); assert.ok(Math.abs(P.otherLobe(a).db + 7.9) < 0.05);
  // hexagonal: 1 + 3m(m+1) elements, and the first grating lobe appears at d = 2/sqrt(3)
  for (const m of [1, 3, 8]) for (const k of ["hex", "rings"]) assert.equal(P.layout(k, 0, m, 0.5).length, 1 + 3 * m * (m + 1));
  const H = d => { const o = P.layout("hex", 0, 4, d); return P.otherLobe(P.free({ ...base, xy: o, w: ones(o) })); };
  assert.ok(H(1).db < -10); assert.ok(Math.abs(H(1.2).db) < 0.01); near(Math.sin(H(1.2).th * Math.PI / 180), 2 / Math.sqrt(3) / 1.2, 2e-3);
  // spiral: correct spacing, and no grating lobe at 1.2 wavelengths
  const sp = P.layout("spiral", 61, 0, 1.2); near(P.nearest(sp), 1.2, 1e-9); assert.ok(P.otherLobe(P.free({ ...base, xy: sp, w: ones(sp) })).db < -5);
  // the edge taper lowers the sidelobes; edge level is correct
  const hx = P.layout("hex", 0, 5, 0.5), w = P.radial(hx, 12), S = q => P.measure(P.cut(P.free({ ...base, xy: hx, w: q }), 0), 0).sll;
  near(Math.min(...w), 10 ** (-12 / 20), 1e-9); assert.ok(S(w) < S(ones(hx)) - 3);
  // element list
  const t = P.parse("0,0\n0.5 0 0.5 90\n# note\n\n−0.5, 0", 256); assert.deepEqual([t.xy, t.w, t.add], [[[0, 0], [0.5, 0], [-0.5, 0]], [1, 0.5, 1], [0, 90, 0]]);
  for (const x of ["", "1", "a,b", "0,0\n0,0", "0,0,-1", "30,0", "0,0,0", "0,0\n1,1\n2,2"]) assert.ok(P.parse(x, 2).error, x);
});
