/* Smith chart and impedance matching */
(function () {
  "use strict";
  const { $, h, form, toolbar, big, rows, msg, asText, sig, engs } = UI, R = E101RF, C0 = 299792458;
  const fields = [
    { id: "r", label: "Load resistance R", unit: "Ω", val: 23, min: 0.1, max: 10000 },
    { id: "x", label: "Load reactance X", unit: "Ω", val: 11.5, min: -10000, max: 10000, help: "Positive is inductive. Negative is capacitive." },
    { id: "f", label: "Frequency", unit: "MHz", val: 2445, min: 0.001, max: 300000, slider: [1, 30000, true] },
    { id: "net", type: "select", label: "Matching network", val: "L", opts: [["L", "L network (2 parts)"], ["Pi", "Pi network (3 parts)"], ["T", "T network (3 parts)"], ["open", "Open stub and line"], ["short", "Shorted stub and line"], ["none", "No matching"]] },
    { id: "q", label: "Network Q", val: 3, min: 0.1, max: 50, slider: [0.5, 15, true], help: "A high Q gives a narrow bandwidth.", show: q => q.net === "Pi" || q.net === "T" },
    { id: "ee", label: "Effective permittivity of the line", val: 2.65, min: 1, max: 40, help: "The microstrip line calculator gives this value.", show: q => q.net === "open" || q.net === "short" },
    { id: "adm", type: "check", label: "Show the admittance grid", val: false },
    { id: "z0", label: "System impedance Z₀", unit: "Ω", val: 50, min: 1, max: 1000, chips: [["50 Ω", 50], ["75 Ω", 75], ["100 Ω", 100]], more: true },
    { id: "vs", label: "VSWR target", val: 2, min: 1.05, max: 10, more: true }
  ];
  let pick = 0, sols = [];
  const fm = form($("#inputs"), fields, (st, id) => { if (id === "net") pick = 0; update(); });
  $("#cases").append(...[["Radio chip 23 + j11.5", 23, 11.5], ["Short antenna 5 − j200", 5, -200], ["Patch edge 200", 200, 0], ["75 Ω cable", 75, 0], ["Amplifier input 10 − j15", 10, -15]].map(([t, r, x]) => h("button", { type: "button", text: t, onclick: () => fm.set({ r, x }) })));
  const sm = Charts.smith($("#smith"), g => { const z = R.mul([fm.st.z0, 0], R.div([1 + g[0], g[1]], [1 - g[0], -g[1]])); fm.set({ r: +Math.max(0.1, z[0]).toPrecision(4), x: +z[1].toPrecision(4) }); });
  const c1 = Charts.chart($("#c-s"));
  const zs = z => `${sig(z[0], 4)} ${z[1] < 0 ? "−" : "+"} j${sig(Math.abs(z[1]), 4)}`;

  function update() {
    const q = fm.st, f = q.f * 1e6, g = R.gamma([q.r, q.x], q.z0), m = R.abs(g), vs = a => a >= 1 ? Infinity : (1 + a) / (1 - a), y = R.inv([q.r, q.x]);
    sols = q.net === "L" ? R.lnet(q.r, q.x, q.z0, f) : q.net === "Pi" || q.net === "T" ? R.three(q.r, q.x, q.z0, f, q.q, q.net === "Pi") : q.net === "none" ? [] : R.stub(q.r, q.x, q.z0, q.net);
    if (pick >= sols.length) pick = 0;
    const N = sols[pick], mm = d => d / 360 * C0 / Math.sqrt(q.ee) / f * 1e3;
    big($("#big"), [["VSWR", sig(vs(m), 3), ": 1", "without matching"], ["Return loss", m < 1e-6 ? "∞" : sig(-20 * Math.log10(m), 3), "dB", `|Γ| = ${sig(m, 3)}`], ["Power to the load", sig((1 - m * m) * 100, 4), "%", `mismatch loss ${sig(-10 * Math.log10(1 - m * m), 3)} dB`]]);
    rows($("#rows"), [["Impedance", zs([q.r, q.x]), "Ω"], ["Normalised impedance", zs([q.r / q.z0, q.x / q.z0])], ["Admittance", zs([y[0] * 1e3, y[1] * 1e3]), "mS"], ["Reflection coefficient", `${sig(m, 4)} ∠ ${sig(R.arg(g) * 180 / Math.PI, 4)}°`], ["Series equivalent", q.x >= 0 ? engs(q.x / (2 * Math.PI * f), "H", 4) : engs(-1 / (2 * Math.PI * f * q.x), "F", 4)]]);
    // solution list
    $("#sols").replaceChildren(...sols.map((n, i) => h("button", { type: "button", "aria-pressed": String(i === pick), text: `${i + 1}. ${n.name}${n.order ? ", " + (n.el[0].pos || "") + " part at the load" : ""}`, onclick: () => { pick = i; update(); } })));
    $("#sols").hidden = !sols.length;
    const lab = e => e.line != null ? [`${sig(e.line, 4)}°`, `${sig(mm(e.line), 3)} mm`] : e.stub ? [`${sig(e.len, 4)}°`, `${sig(mm(e.len), 3)} mm`] : [e.L != null ? engs(e.L, "H", 3) : engs(e.C, "F", 3)];
    $("#net-panel").hidden = !N || !N.el.length;
    msg($("#status"), sols.length ? "ok" : m < 0.02 ? "ok" : "warn", sols.length ? "" : m < 0.02 ? "The load is already matched." : "Select a matching network to see the parts.");
    const path = [[R.gamma([q.r, q.x], q.z0)]], paths = [], marks = [];
    if (N) {
      Charts.ladder($("#sch"), N.el.map(e => ({ pos: e.stub ? "shunt" : e.line != null ? "series" : e.pos, kind: e.stub || (e.line != null ? "line" : e.L != null ? "L" : "C"), label: lab(e) })).reverse(), sig(q.z0, 3) + " Ω", "Load");
      let z = [q.r, q.x];
      N.el.forEach((e, k) => { const pts = []; for (let i = 0; i <= 60; i++) pts.push(R.gamma(R.apply(z, e, f, f, q.z0, i / 60), q.z0)); z = R.apply(z, e, f, f, q.z0); paths.push({ pts, c: k + 2 }); });
      $("#steps").replaceChildren(...N.el.map((e, k) => { const zz = N.el.slice(0, k + 1).reduce((a, b) => R.apply(a, b, f, f, q.z0), [q.r, q.x]); return h("tr", {}, h("td", {}, h("i", { style: `display:inline-block;width:14px;border-top:3px solid var(--s${k + 2});margin-right:8px;vertical-align:middle` }), e.line != null ? "Line from the load" : e.stub ? `${e.stub === "open" ? "Open" : "Shorted"} stub` : `${e.pos === "series" ? "Series" : "Shunt"} ${e.L != null ? "inductor" : "capacitor"}`), h("td", { class: "n", text: lab(e).join(" = ") }), h("td", { class: "n", text: zs(zz) + " Ω" })); }));
      marks.push({ g: [0, 0], c: 4, label: "Matched", dy: 0.08 });
    }
    marks.push({ g: path[0][0], c: 1, label: "Load" });
    sm.set({ z0: q.z0, adm: q.adm, vswr: q.vs, paths, marks });
    // sweep
    const fs = Array.from({ length: 401 }, (_, i) => f * (0.5 + i / 400)), db = a => Math.max(-60, 20 * Math.log10(Math.max(a, 1e-6))), s0 = fs.map(x => db(R.abs(R.gamma(R.loadZ(q.r, q.x, x, f), q.z0)))), u = f >= 1e9 ? [1e9, "GHz"] : f >= 1e6 ? [1e6, "MHz"] : [1e3, "kHz"], lim = 20 * Math.log10((q.vs - 1) / (q.vs + 1));
    const ser = [{ name: "Without matching", x: fs.map(x => x / u[0]), y: s0, c: 2, dash: "6 4" }]; let bw = null;
    if (N) { const s1 = fs.map(x => db(R.abs(R.gamma(R.zin(N, q.r, q.x, x, f, q.z0), q.z0)))); ser.unshift({ name: "With matching", x: ser[0].x, y: s1, c: 1 }); let a = 200, b = 200; while (a > 0 && s1[a - 1] <= lim) a--; while (b < 400 && s1[b + 1] <= lim) b++; bw = [fs[a], fs[b], a === 0 || b === 400]; }
    c1.set({ height: 300, x: { label: `Frequency (${u[1]})` }, y: { label: "S11 (dB)", min: -50, max: 0 }, series: ser, h: [{ y: lim, label: `VSWR ${sig(q.vs, 3)}`, below: true }], band: bw ? [{ x0: bw[0] / u[0], x1: bw[1] / u[0] }] : [] });
    $("#bw").textContent = bw ? `The match is better than VSWR ${sig(q.vs, 3)} across ${bw[2] ? "more than " : ""}${engs(bw[1] - bw[0], "Hz", 3)} (${sig((bw[1] - bw[0]) / f * 100, 3)} % of the frequency).` : "";
  }
  toolbar($("#bar"), { forms: () => [fm], text: () => asText("Impedance match, electronics101.online", $("#rows"), $("#big")) + "\n" + [...$("#steps").rows].map(r => [...r.cells].map(c => c.textContent).join(": ")).join("\n") });
  update();
})();
