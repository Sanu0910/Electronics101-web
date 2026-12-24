/* PCB via calculator */
(function () {
  "use strict";
  const { $, s, form, toolbar, big, rows, msg, asText, sig, eng, engs } = UI, V = E101Via;
  const fields = [
    { id: "d", label: "Finished hole diameter", len: true, val: 0.25, min: 0.05, max: 10, slider: [0.1, 2, true], chips: [["0.1 mm", 0.1], ["0.2 mm", 0.2], ["0.3 mm", 0.3], ["0.5 mm", 0.5]] },
    { id: "h", label: "Board thickness", len: true, val: 1.6, min: 0.05, max: 20, slider: [0.2, 6, true] },
    { id: "len", label: "Length that the signal uses", len: true, val: 0.4, min: 0.01, max: 20, slider: [0.05, 6, true], help: "From the first signal layer to the second one. The remaining part is a stub." },
    { id: "pad", label: "Pad diameter", len: true, val: 0.5, min: 0.1, max: 20 },
    { id: "anti", label: "Antipad diameter (hole in the planes)", len: true, val: 0.8, min: 0.15, max: 30 },
    { id: "nret", type: "seg", label: "Ground vias near the signal via", val: 1, opts: [[0, "None"], [1, "1"], [2, "2"], [4, "4"]] },
    { id: "sret", label: "Distance to the ground vias", len: true, val: 1, min: 0.15, max: 50, slider: [0.4, 5, true], show: q => q.nret > 0 },
    { id: "i", label: "DC current", unit: "A", val: 0.5, min: 0, max: 1000, slider: [0, 20] },
    { id: "dr", label: "Data rate", unit: "Gb/s", val: 10, min: 0.01, max: 224, slider: [0.5, 112, true] },
    { id: "er", label: "Relative permittivity εr", val: 4.2, min: 1, max: 20, more: true },
    { id: "plate", label: "Plating thickness", unit: "µm", val: 20, min: 5, max: 100, chips: [["18", 18], ["20", 20], ["25", 25]], more: true },
    { id: "dt", label: "Permitted temperature rise", unit: "°C", val: 10, min: 1, max: 100, more: true },
    { id: "z0", label: "Impedance of the trace", unit: "Ω", val: 50, min: 10, max: 200, more: true },
    { id: "tr", label: "Rise time of the signal", unit: "ps", val: 35, min: 1, max: 100000, more: true }
  ];
  const fm = form($("#inputs"), fields, () => update()), c1 = Charts.chart($("#c-stub")), c2 = Charts.chart($("#c-z")), c3 = Charts.chart($("#c-i"));

  function draw(q, D) { // cross-section; the scale is the same in both directions
    const x1 = Math.max(q.anti * 1.6, q.nret ? q.sret + D * 1.8 : 0), xl = q.nret > 1 ? x1 : q.anti * 1.6, W = xl + x1, H = q.h, m = Math.max(W, H * 1.6), top = m * 0.11, fs = m / 30, cu = Math.max(0.035, m * 0.006);
    const svg = s("svg", { viewBox: `${-xl - m * 0.24} ${-top} ${W + m * 0.3} ${H + top * 2}`, role: "img", "aria-label": "Cross-section of the via with its pads, planes and stub, drawn to scale" });
    svg.style.cssText = "max-height:400px;margin:0 auto";
    const R = (x, y, w, hh, f, o) => svg.append(s("rect", { x, y, width: Math.max(w, 0), height: hh, fill: f, ...o })), T = (x, y, t, a) => { const e = s("text", { x, y, "text-anchor": a || "middle", "font-size": fs, "font-weight": 600, fill: "var(--fg)", stroke: "var(--panel)", "stroke-width": fs * 0.2, "paint-order": "stroke" }); e.textContent = t; svg.append(e); };
    const L = (d, w, dash) => svg.append(s("path", { d, stroke: "var(--faint)", "stroke-width": w || fs * 0.09, fill: "none", "stroke-dasharray": dash })), U = v => fm.len(v, 3).join(" ");
    R(-xl, 0, W, H, "var(--diel)");
    const rets = q.nret ? (q.nret > 1 ? [q.sret, -q.sret] : [q.sret]) : [], planes = [0.34, 0.66].map(k => Math.max(k * H, cu * 2));
    for (const y of planes) { R(-xl, y - cu / 2, xl - q.anti / 2, cu, "var(--gnd)"); R(q.anti / 2, y - cu / 2, x1 - q.anti / 2, cu, "var(--gnd)"); }
    const barrel = (x, c) => { R(x - D / 2, 0, D, H, c); R(x - q.d / 2, 0, q.d, H, "var(--air)"); R(x - q.pad / 2, -cu, q.pad, cu, c); R(x - q.pad / 2, H, q.pad, cu, c); };
    rets.forEach(x => barrel(x, "var(--gnd)")); barrel(0, "var(--copper)");
    const len = Math.min(q.len, H), stub = H - len;
    R(-xl, -cu, xl - q.pad / 2 + 0.001, cu, "var(--copper)");
    if (!rets.length) R(D / 2, len - (stub > 0 ? cu / 2 : 0), x1 - D / 2, cu, "var(--copper)"); else R(-xl, len - (stub > 0 ? cu / 2 : 0), xl - D / 2, cu, "var(--copper)");
    if (stub > 1e-6) { svg.append(s("rect", { x: -D / 2, y: len, width: D, height: stub, fill: "var(--bad)", opacity: 0.45 })); const x = D / 2 + fs * 0.5; L(`M${x} ${len}v${stub}`); T(x + fs * 0.3, len + stub / 2 + fs * 0.35, `stub ${U(stub)}`, "start"); }
    L(`M${-xl - fs * 0.6} 0V${len}`); T(-xl - fs * 0.9, len / 2 + fs * 0.35, U(len), "end");
    T(0, -top * 0.42, `hole ${U(q.d)}`); if (rets[0]) { const y = H + top * 0.38; L(`M0 ${y}H${rets[0]}`); T(rets[0] / 2, y + fs * 1.15, U(q.sret)); }
    $("#draw").replaceChildren(svg);
  }

  function update() {
    const q = fm.st, D = q.d + 2 * q.plate / 1e3, bad = q.pad < D ? "The pad must be larger than the drilled hole." : q.anti <= q.pad ? "The antipad must be larger than the pad." : q.nret && q.sret <= D * (q.nret > 1 ? q.nret / 2 + 0.1 : 1) ? "The ground vias touch the signal via. Increase the distance." : q.len > q.h * 1.0001 ? "The signal length cannot be more than the board thickness." : "";
    $("#out").hidden = !!bad; if (bad) { msg($("#status"), "bad", bad); return; }
    const par = { d: q.d, plate: q.plate / 1e3, pad: q.pad, anti: q.anti, h: q.h, len: q.len, er: q.er, nret: q.nret, sret: q.sret, z0: q.z0, tr: q.tr * 1e-12, i: q.i, dt: q.dt }, v = V.via(par), fN = q.dr / 2 * 1e9, sl = V.stubLoss(fN, v.stub, q.er, v.z, q.z0);
    draw(q, D);
    big($("#big"), [["Impedance, estimate", sig(v.z, 3), "Ω", `trace ${sig(q.z0, 3)} Ω`], ["Inductance", ...eng(v.L, "H", 3), q.nret ? "loop with the ground vias" : "one via, no return path"], ["Stub resonance", ...(isFinite(v.fn) ? eng(v.fn, "Hz", 3) : ["None", ""]), isFinite(v.fn) ? `stub ${fm.len(v.stub, 3).join(" ")}` : "no stub"], ["Current for one via", sig(v.imax, 3), "A", `${sig(q.dt, 3)} °C rise`]]);
    const notes = [];
    if (v.fn < fN * 3) notes.push(`The stub resonance is ${sig(v.fn / fN, 2)} times the Nyquist frequency of ${engs(fN, "Hz", 3)}. Remove the stub with back-drilling, or use a lower layer.`);
    if (v.count > 1) notes.push(`Use ${v.count} vias for ${sig(q.i, 3)} A.`);
    if (v.aspect > 10) notes.push(`The board thickness is ${sig(v.aspect, 3)} times the hole. Many manufacturers permit 8 to 10.`);
    if (!q.nret) notes.push("Put a ground via near the signal via. Without it, the return current has no short path.");
    msg($("#status"), notes.length ? "warn" : "ok", notes.join(" ") || "The stub, the current and the hole size are in the usual limits.");
    const fm_ = Math.min(110e9, Math.max(fN * 4, isFinite(v.fn) ? v.fn * 1.6 : 0)), X = Array.from({ length: 501 }, (_, i) => fm_ * i / 500);
    c1.set({ height: 300, x: { label: "Frequency (GHz)", tip: a => sig(a, 4) + " GHz" }, y: { label: "Transmission past the stub (dB)", min: -30, max: 1 }, series: [{ name: "With the stub", x: X.map(a => a / 1e9), y: X.map(f => Math.max(-60, V.stubLoss(f, v.stub, q.er, v.z, q.z0))), c: 1 }, { name: "Back-drilled, 0.2 mm stub", x: X.map(a => a / 1e9), y: X.map(f => Math.max(-60, V.stubLoss(f, Math.min(0.2, v.stub), q.er, v.z, q.z0))), c: 4, dash: "6 4" }], v: [{ x: fN / 1e9, label: "Nyquist" }] });
    const as = Array.from({ length: 80 }, (_, i) => q.pad * (1.1 + i * 0.03)), k = fm.units === "mil" ? 0.0254 : 1;
    c2.set({ height: 260, x: { label: `Antipad diameter (${fm.units})`, tip: a => sig(a, 3) + " " + fm.units }, y: { label: "Impedance (Ω)", tip: a => sig(a, 3) + " Ω" }, series: [{ name: "Via impedance", x: as.map(a => a / k), y: as.map(a => V.via({ ...par, anti: a }).z), c: 1 }], h: [{ y: q.z0, label: "Trace" }], v: [{ x: q.anti / k, label: "Your antipad" }] });
    const ds = Array.from({ length: 80 }, (_, i) => 0.1 * 20 ** (i / 79));
    c3.set({ height: 260, x: { label: `Finished hole (${fm.units})`, tip: a => sig(a, 3) + " " + fm.units }, y: { label: "Current for one via (A)", min: 0, tip: a => sig(a, 3) + " A" }, series: [{ name: "Current", x: ds.map(a => a / k), y: ds.map(a => V.via({ ...par, d: a }).imax), c: 1 }], v: [{ x: q.d / k, label: "Your via" }] });
    rows($("#rows"), [["Capacitance to the planes", ...eng(v.C, "F", 3)], ["Inductance of the via alone", ...eng(v.Lself, "H", 3)], ["Inductive reactance at Nyquist", ...eng(2 * Math.PI * fN * v.L, "Ω", 3)], ["Loss from the stub at Nyquist", sl > -0.0005 ? "0" : sig(-sl, 3), "dB"], ["Largest reflection, estimate", sig(v.refl * 100, 2), "%"], ["Signal delay in the via", ...eng(v.t * q.len / q.h, "s", 3)], ["DC resistance, signal length", ...eng(v.R, "Ω", 3)], ["Voltage drop for one via", ...eng(v.drop, "V", 3)], ["Vias for your current", String(v.count)], ["Thermal resistance, full board", sig(v.rth, 3), "K/W"], ["Hole aspect ratio", sig(v.aspect, 3) + " : 1"], ["Drilled hole", ...fm.len(v.D, 3)]]);
  }
  $("#csv").addEventListener("click", () => c1.csv("via-stub.csv"));
  toolbar($("#bar"), { forms: () => [fm], units: true, text: () => asText("PCB via, electronics101.online", $("#rows"), $("#big")) });
  update();
})();
