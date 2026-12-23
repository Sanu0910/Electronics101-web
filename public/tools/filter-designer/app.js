/* LC filter designer */
(function () {
  "use strict";
  const { $, h, form, toolbar, big, rows, msg, asText, sig, eng, engs, save } = UI, R = E101RF, band = q => q.type === "BP" || q.type === "BS";
  const KIND = { butterworth: "Butterworth", chebyshev: "Chebyshev", bessel: "Bessel" }, TYPE = { LP: "low-pass", HP: "high-pass", BP: "band-pass", BS: "band-stop" };
  const fields = [
    { id: "type", type: "seg", label: "Filter type", val: "LP", opts: [["LP", "Low"], ["HP", "High"], ["BP", "Band"], ["BS", "Notch"]] },
    { id: "kind", type: "select", label: "Response", val: "chebyshev", opts: [["butterworth", "Butterworth: flat passband"], ["chebyshev", "Chebyshev: steep, with ripple"], ["bessel", "Bessel: constant delay"]] },
    { id: "f0", label: "Cutoff or centre frequency", unit: "MHz", val: 1000, min: 0.001, max: 100000, slider: [1, 10000, true] },
    { id: "bw", label: "Bandwidth", unit: "MHz", val: 200, min: 0.0001, max: 100000, show: band },
    { id: "N", label: "Order (number of resonators or elements)", val: 5, min: 1, max: 10, int: true, slider: [1, 10] },
    { id: "ripple", label: "Passband ripple", unit: "dB", val: 0.1, min: 0.001, max: 3, chips: [["0.01", 0.01], ["0.1", 0.1], ["0.5", 0.5], ["1", 1]], show: q => q.kind === "chebyshev" },
    { id: "snap", type: "select", label: "Component values", val: "exact", opts: [["exact", "Exact values"], ["E24", "Nearest E24 value (5 %)"], ["E12", "Nearest E12 value (10 %)"]] },
    { id: "ql", label: "Inductor Q", unit: "0 = ideal", val: 0, min: 0, max: 100000, chips: [["Ideal", 0], ["Chip 40", 40], ["Air core 120", 120]], help: "Use the Q from the data sheet at your frequency." },
    { id: "first", type: "seg", label: "First element", val: "series", opts: [["series", "Series"], ["shunt", "Shunt"]], more: true },
    { id: "edge", type: "select", label: "Chebyshev cutoff definition", val: "ripple", opts: [["ripple", "Edge of the ripple band"], ["3db", "−3 dB point"]], show: q => q.kind === "chebyshev", more: true },
    { id: "qc", label: "Capacitor Q", unit: "0 = ideal", val: 0, min: 0, max: 100000, more: true },
    { id: "r0", label: "Source impedance", unit: "Ω", val: 50, min: 0.1, max: 10000, more: true },
    { id: "fs", label: "Stopband check: frequency", unit: "MHz", val: 2000, min: 0.001, max: 1000000, more: true },
    { id: "as", label: "Stopband check: attenuation", unit: "dB", val: 30, min: 1, max: 150, more: true }
  ];
  let D = null, W = null, was = 1000;
  const fm = form($("#inputs"), fields, () => update(), { link: (q, id) => {
    // keep the stopband check at a useful frequency for the new type
    if (id === "type") q.fs = { LP: 2 * q.f0, HP: q.f0 / 2, BP: q.f0 + 1.5 * q.bw, BS: q.f0 }[q.type];
    else if (id === "f0") { q.fs = q.fs * q.f0 / was; if (band(q)) q.bw = q.bw * q.f0 / was; }
    was = q.f0;
  } });
  was = fm.st.f0;
  const c1 = Charts.chart($("#c-s")), c2 = Charts.chart($("#c-p")), c3 = Charts.chart($("#c-g")), sm = Charts.smith($("#smith"));

  function update() {
    const q = fm.st, p = { type: q.type, kind: q.kind, N: q.N, ripple: q.ripple, edge3: q.edge === "3db", f0: q.f0 * 1e6, bw: q.bw * 1e6, r0: q.r0, first: q.first };
    if (band(q) && q.bw >= 2 * q.f0) { msg($("#status"), "bad", "The bandwidth must be less than two times the centre frequency."); return; }
    const ideal = R.design(p), d = D = { ...ideal, el: ideal.el.map(e => ({ ...e, L: e.L == null ? null : R.snap(e.L, q.snap), C: e.C == null ? null : R.snap(e.C, q.snap) })) };
    const f0 = p.f0, span = band(q) ? Math.min(20, Math.max(1.5, 1 + 4 * q.bw / q.f0)) : 10, fs = Array.from({ length: 1201 }, (_, i) => f0 / span * Math.pow(span * span, i / 1200));
    const w = W = R.sweep(d, fs, q.ql, q.qc), real = q.snap !== "exact" || q.ql > 0 || q.qc > 0, wi = real ? R.sweep(ideal, fs) : null;
    const pk = Math.max(...w.s21), pass = w.s21.map(v => v >= pk - 3.0103), a = pass.indexOf(true), b = pass.lastIndexOf(true), n0 = pass.indexOf(false), n1 = pass.lastIndexOf(false);
    const F = i => engs(fs[i], "Hz", 4), at = f => 20 * Math.log10(R.abs(R.sparam(d, f, q.ql, q.qc).s21));
    const passI = fs.map((_, i) => i).filter(i => pass[i]);
    const edge = q.type === "LP" ? ["−3 dB frequency", ...eng(fs[b], "Hz", 4)] : q.type === "HP" ? ["−3 dB frequency", ...eng(fs[a], "Hz", 4)] : q.type === "BP" ? ["−3 dB bandwidth", ...eng(fs[b] - fs[a], "Hz", 4), `${F(a)} to ${F(b)}`] : ["−3 dB notch width", ...eng(fs[n1] - fs[n0], "Hz", 4), `${F(n0)} to ${F(n1)}`];
    const fc = q.type === "BP" ? f0 : q.type === "LP" ? f0 / 2 : f0 * 2;
    big($("#big"), [edge, ["Attenuation", sig(-at(q.fs * 1e6), 3), "dB", "at " + engs(q.fs * 1e6, "Hz", 4)], ["Best insertion loss", -pk < 0.001 ? "0" : sig(-pk, 3), "dB", "in the passband"], ["Delay", ...eng(R.sweep(d, [fc], q.ql, q.qc).gd[0], "s", 3), "at " + engs(fc, "Hz", 3)]]);
    const need = R.order(p, q.fs * 1e6, q.as), got = -at(q.fs * 1e6) >= q.as;
    const notes = [];
    if (Math.abs(d.rl / d.rs - 1) > 0.01) notes.push(`This response needs a ${sig(d.rl, 4)} Ω load. Use an odd order for equal impedances.`);
    msg($("#status"), got && !notes.length ? "ok" : "warn", (got ? `The filter gives ${sig(q.as, 3)} dB at ${engs(q.fs * 1e6, "Hz", 4)}.` : need ? `The stopband check needs order ${need} for ${sig(q.as, 3)} dB at ${engs(q.fs * 1e6, "Hz", 4)}.` : "No order up to 10 meets the stopband check.") + (notes.length ? " " + notes.join(" ") : ""));
    const val = e => [e.L != null ? engs(e.L, "H", 3) : null, e.C != null ? engs(e.C, "F", 3) : null].filter(Boolean);
    Charts.ladder($("#sch"), d.el.map(e => ({ pos: e.pos, kind: e.join ? (e.join === "s" ? "Ls" : "Lp") : e.L != null ? "L" : "C", label: val(e) })), engs(d.rs, "Ω", 3), engs(d.rl, "Ω", 3));
    $("#parts").replaceChildren(...d.el.map((e, i) => h("tr", {}, h("td", { text: String(i + 1) }), h("td", { text: (e.pos === "series" ? "Series" : "Shunt") + (e.join ? (e.join === "s" ? ", L and C in series" : ", L and C in parallel") : "") }), h("td", { class: "n", text: sig(e.g, 5) }), h("td", { class: "n", text: e.L != null ? engs(e.L, "H", 4) : "–" }), h("td", { class: "n", text: e.C != null ? engs(e.C, "F", 4) : "–" }))));
    const mx = { label: "Frequency", log: true, fmt: v => engs(v, "Hz", 3), tip: v => engs(v, "Hz", 5) };
    c1.set({ height: 330, x: mx, y: { label: "Magnitude (dB)", min: -80, max: 3 }, series: [{ name: "Transmission S21", x: fs, y: w.s21, c: 1 }, { name: "Reflection S11", x: fs, y: w.s11, c: 2 }, ...(wi ? [{ name: "S21, ideal parts", x: fs, y: wi.s21, c: 3, dash: "6 4" }] : [])], v: [{ x: q.fs * 1e6, label: "Stopband check" }], h: [{ y: -q.as, label: "" }] });
    const lo = passI.length ? fs[passI[0]] : fs[0], hi = passI.length ? fs[passI[passI.length - 1]] : fs[1200], zx = q.type === "BS" ? [f0 / 2, f0 * 2] : [lo, hi];
    c2.set({ height: 260, x: { ...mx, min: zx[0], max: zx[1] }, y: { label: "S21 (dB)", min: Math.max(-40, pk - 3.2), max: 0.2 }, series: [{ name: "S21", x: fs, y: w.s21, c: 1 }, ...(wi ? [{ name: "Ideal parts", x: fs, y: wi.s21, c: 3, dash: "6 4" }] : [])] });
    const gd = w.gd.map(v => v * 1e9), gp = passI.map(i => gd[i]).sort((x, y) => x - y);
    c3.set({ height: 260, x: mx, y: { label: "Group delay (ns)", min: 0, max: q.type === "BS" ? gp[Math.floor(gp.length * 0.97)] * 1.3 : Math.max(...gp) * 1.15 }, series: [{ name: "Delay", x: fs, y: gd, c: 1 }] });
    sm.set({ z0: q.r0, vswr: 2, paths: [{ pts: w.raw.map(s => s.s11), c: 1, w: 0.012 }], marks: [{ g: R.sparam(d, f0, q.ql, q.qc).s11, c: 2, label: engs(f0, "Hz", 3) }] });
    rows($("#rows"), [["Response", KIND[q.kind]], ["Type", TYPE[q.type]], ["Order", String(q.N)], ["Source / load", `${sig(d.rs, 4)} / ${sig(d.rl, 4)}`, "Ω"]]);
  }
  /* exports */
  const name = () => `${fm.st.kind}-${TYPE[fm.st.type]}-n${fm.st.N}`;
  $("#x-spice").addEventListener("click", () => {
    const q = fm.st, L = [`* ${KIND[q.kind]} ${TYPE[q.type]}, order ${q.N}, ${q.f0} MHz. electronics101.online`, "V1 src 0 AC 2", `RS src n1 ${D.rs}`]; let n = 1;
    D.el.forEach((e, i) => {
      const k = i + 1, l = e.L && e.L.toExponential(6), c = e.C && e.C.toExponential(6), ser = e.pos === "series", a = "n" + n, b = ser ? "n" + ++n : "0", w = 2 * Math.PI * q.f0 * 1e6;
      const ind = (x, y) => q.ql ? [`L${k} ${x} m${k} ${l}`, `RL${k} m${k} ${y} ${(w * e.L / q.ql).toExponential(4)}`] : [`L${k} ${x} ${y} ${l}`];
      if (e.join === "s") L.push(...ind(a, "x" + k), `C${k} x${k} ${b} ${c}`);
      else { if (e.L) L.push(...ind(a, b)); if (e.C) L.push(`C${k} ${a} ${b} ${c}`); }
    });
    const f = q.f0 * 1e6; L.push(`RL n${n} 0 ${D.rl}`, `.ac dec 200 ${(f / 10).toExponential(3)} ${(f * 10).toExponential(3)}`, `* S21 = V(n${n}) * sqrt(RS/RL)`, ".end"); save(name() + ".cir", L.join("\n"));
  });
  $("#x-s2p").addEventListener("click", () => {
    const pair = v => `${v[0].toFixed(8)} ${v[1].toFixed(8)}`;
    save(name() + ".s2p", ["! electronics101.online", D.rl === D.rs ? "" : `! Port 1 is ${D.rs} ohm and port 2 is ${D.rl.toFixed(4)} ohm. The data is normalised to these port impedances.`, `# HZ S RI R ${D.rs}`, ...W.f.map((f, i) => { const s = W.raw[i]; return `${f.toFixed(1)} ${pair(s.s11)} ${pair(s.s21)} ${pair(s.s21)} ${pair(s.s22)}`; })].filter(Boolean).join("\n"));
  });
  $("#x-csv").addEventListener("click", () => c1.csv(name() + ".csv"));
  toolbar($("#bar"), { forms: () => [fm], text: () => asText("LC filter, electronics101.online", $("#rows"), $("#big")) + "\n" + D.el.map((e, i) => `${i + 1}. ${e.pos}: ${[e.L && engs(e.L, "H", 4), e.C && engs(e.C, "F", 4)].filter(Boolean).join(", ")}`).join("\n") });
  update();
})();
