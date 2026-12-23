/* Microstrip line calculator */
(function () {
  "use strict";
  const { $, form, toolbar, big, rows, msg, asText, sig, later } = UI, F = E101Field, M = XS.MATERIALS;
  const synth = q => q.mode === "synth";
  const fields = [
    { id: "mode", type: "seg", label: "What do you want to find?", val: "synth", opts: [["synth", "Trace width"], ["analyse", "Impedance"]] },
    { id: "z", label: "Target impedance Z₀", unit: "Ω", val: 50, min: 5, max: 250, slider: [15, 150], chips: [["50 Ω", 50], ["75 Ω", 75], ["100 Ω", 100]], show: synth },
    { id: "w", label: "Trace width W", len: true, val: 1.1, min: 0.005, max: 200, slider: [0.05, 10, true], show: q => !synth(q) },
    { id: "mat", type: "select", label: "Board material", val: "ro4003c", opts: [...M.map(m => [m.id, `${m.name} (εr ${m.er})`]), ["custom", "Custom material"]] },
    { id: "h", label: "Board thickness h", len: true, val: 0.508, min: 0.005, max: 20, slider: [0.05, 3.2, true], help: "Distance from the trace to the ground plane." },
    { id: "f", label: "Frequency", unit: "GHz", val: 10, min: 0.001, max: 200, slider: [0.1, 100, true] },
    { id: "er", label: "Relative permittivity εr", val: 3.38, min: 1.0001, max: 40, more: true },
    { id: "tand", label: "Loss tangent tan δ", val: 0.0027, min: 0, max: 0.5, more: true },
    { id: "t", label: "Copper thickness t", unit: "µm", val: 35, min: 0.5, max: 500, chips: [["½ oz", 17.5], ["1 oz", 35], ["2 oz", 70]], more: true },
    { id: "rough", label: "Copper roughness (RMS)", unit: "µm", val: 0, min: 0, max: 10, help: "0 means smooth copper. Rolled copper is about 0.3 µm. Standard ED copper is about 2 µm.", more: true },
    { id: "sigma", label: "Conductivity", unit: "MS/m", val: 58, min: 0.1, max: 70, more: true },
    { id: "disp", type: "check", label: "Include frequency dispersion", val: true, more: true },
    { id: "len", label: "Line length", len: true, val: 25, min: 0.01, max: 5000, help: "For the total loss, the delay and the phase.", more: true },
    { id: "tw", label: "Tolerance: width", unit: "± µm", val: 25, min: 0, max: 500, more: true },
    { id: "th", label: "Tolerance: thickness", unit: "± %", val: 5, min: 0, max: 40, more: true },
    { id: "te", label: "Tolerance: εr", unit: "± %", val: 1.5, min: 0, max: 40, more: true }
  ];
  const link = (st, id) => {
    if (id === "mat" && st.mat !== "custom") { const m = M.find(x => x.id === st.mat); Object.assign(st, { er: m.er, tand: m.tand, h: m.h }); }
    if (id === "er" || id === "tand") st.mat = "custom";
  };
  const fm = form($("#inputs"), fields, () => update(), { link });
  const xs = XS.crossSection($("#xs"), 320), cz = Charts.chart($("#c-z")), cl = Charts.chart($("#c-l")), ce = Charts.chart($("#c-e"));
  const par = (st, o) => ({ w: 0, h: st.h, t: st.t / 1e3, er: st.er, tand: st.tand, f: st.f, sigma: st.sigma * 1e6, rough: st.rough, disp: st.disp, ...o });
  const range = (a, b, n) => Array.from({ length: n }, (_, i) => a * Math.pow(b / a, i / (n - 1)));

  const slow = later((p, r) => {
    const s = { type: "ms", w: p.w, h: p.h, t: p.t, er: p.er }, ok = p.w / p.h < 40 && p.w / p.h > 0.02 && p.t < 2 * p.h;
    $("#xs-panel").hidden = !ok;
    if (!ok) { $("#check").textContent = ""; return; }
    xs.set(s, "even", fm.len);
    const c = F.modeLine(s, "even");
    $("#check").textContent = `Independent check: the 2D field solver gives ${sig(c.z0, 4)} Ω at low frequency. The closed-form equations give ${sig(r.z0dc, 4)} Ω.`;
  }, 60);

  function update() {
    const st = fm.st, p = par(st);
    p.w = synth(st) ? F.synth(st.z, p) : st.w;
    if (!isFinite(p.w)) { msg($("#status"), "bad", "No trace width gives this impedance on this board. Change the impedance or the board thickness."); $("#out").hidden = true; return; }
    $("#out").hidden = false;
    const r = F.microstrip(p), len = v => fm.len(v, 4), u = p.w / p.h;
    big($("#big"), [
      synth(st) ? ["Trace width", ...len(p.w), `for ${sig(st.z, 4)} Ω at ${sig(st.f, 4)} GHz`] : ["Impedance Z₀", sig(r.z0, 4), "Ω", `at ${sig(st.f, 4)} GHz`],
      ["Effective permittivity", sig(r.ee, 4), "", `${sig(r.eedc, 4)} at low frequency`],
      ["Guided wavelength", ...len(r.lg), `quarter wave ${len(r.lg / 4).join(" ")}`],
      ["Loss", sig(r.a, 3), "dB/m", `${sig(r.a * st.len / 1e3, 3)} dB in ${len(st.len).join(" ")}`]
    ]);
    const warn = [];
    if (r.fc < st.f) warn.push(`The line can carry a higher-order mode above ${sig(r.fc, 3)} GHz. Use a thinner board.`);
    if (u < 0.05 || u > 20) warn.push("W/h is outside the range where the dispersion equations are verified (0.1 to 10).");
    if (r.thin) warn.push("The copper is thinner than three skin depths. The real conductor loss is higher.");
    msg($("#status"), "warn", warn.join(" "));
    // worst-case corners
    const Z = (a, b, c) => F.microstrip({ ...p, w: Math.max(p.w + a * st.tw / 1e3, p.w * 0.1), h: p.h * (1 + b * st.th / 100), er: Math.max(1.0001, p.er * (1 + c * st.te / 100)) }).z0;
    const zl = Z(1, -1, 1), zh = Z(-1, 1, -1);
    rows($("#rows"), [
      ["Impedance Z₀", sig(r.z0, 4), "Ω"], ["Trace width W", ...len(p.w)], ["W / h", sig(u, 4)],
      ["Worst-case impedance", `${sig(zl, 3)} to ${sig(zh, 3)}`, "Ω"],
      ["Conductor loss", sig(r.ac, 3), "dB/m"], ["Dielectric loss", sig(r.ad, 3), "dB/m"],
      ["Skin depth", sig(r.delta, 3), "µm"], ["Roughness factor", sig(r.rough, 3)],
      ["Phase velocity", sig(r.vp / F.C0, 4), "c"], ["Group velocity", sig(r.vg / F.C0, 4), "c"],
      ["Delay of the line", sig(r.delay * st.len / 1e3, 4), "ns"], ["Electrical length", sig(st.len / r.lg * 360, 5), "°"],
      ["Capacitance", sig(1e10 / (r.vp * r.z0), 4), "pF/cm"], ["Inductance", sig(r.z0 / r.vp * 1e7, 4), "nH/cm"],
      ["First higher-order mode", sig(r.fc, 3), "GHz"]
    ]);
    const ws = range(p.h * 0.1, Math.max(p.h * 8, p.w * 1.5), 120), mil = fm.units === "mil" ? 0.0254 : 1;
    cz.set({ height: 270, x: { label: `Trace width (${fm.units})`, log: true }, y: { label: "Z₀ (Ω)" }, series: [{ name: "Z₀", x: ws.map(w => w / mil), y: ws.map(w => F.microstrip({ ...p, w }).z0), c: 1 }], v: [{ x: p.w / mil, label: "This design" }], h: [{ y: r.z0, label: sig(r.z0, 4) + " Ω" }] });
    const fs = range(Math.max(0.05, Math.min(0.1, st.f / 2)), Math.max(st.f * 3, 1), 120), fr = fs.map(f => F.microstrip({ ...p, f }));
    cl.set({ height: 270, x: { label: "Frequency (GHz)", log: true }, y: { label: "Loss (dB/m)", min: 0 }, series: [{ name: "Total", x: fs, y: fr.map(q => q.a), c: 1 }, { name: "Conductor", x: fs, y: fr.map(q => q.ac), c: 2 }, { name: "Dielectric", x: fs, y: fr.map(q => q.ad), c: 3 }], v: [{ x: st.f, label: "" }] });
    ce.set({ height: 270, x: { label: "Frequency (GHz)", log: true }, y: { label: "Z₀ (Ω)" }, series: [{ name: "Z₀", x: fs, y: fr.map(q => q.z0), c: 1 }], v: [{ x: st.f, label: "This design" }] });
    $("#lengths").replaceChildren(...[[45, "Branch-line and hybrid sections"], [90, "Quarter-wave transformer, open or short stub"], [180, "Half-wave resonator"], [360, "Full wavelength"]].map(([d, t]) => UI.h("tr", {}, UI.h("td", { text: d + "°" }), UI.h("td", { class: "n", text: len(r.lg * d / 360).join(" ") }), UI.h("td", { text: t }))));
    slow(p, r);
  }
  const tb = $("#materials");
  for (const m of M) tb.append(UI.h("tr", { class: "pick", tabindex: 0, title: "Use " + m.name, onclick: () => pick(m), onkeydown: e => { if (e.key === "Enter") pick(m); } }, UI.h("td", { text: m.name }), UI.h("td", { class: "n", text: m.er.toFixed(2) + (m.design ? ` (design ${m.design})` : "") }), UI.h("td", { class: "n", text: m.tand.toFixed(4) }), UI.h("td", { text: m.note })));
  function pick(m) { fm.set({ mat: m.id, er: m.er, tand: m.tand, h: m.h }); $("#inputs").scrollIntoView({ block: "center" }); UI.toast(m.name + " is selected."); }
  toolbar($("#bar"), { forms: () => [fm], units: true, text: () => asText("Microstrip line, electronics101.online", $("#big"), $("#rows")) });
  $("#csv").addEventListener("click", () => cl.csv("microstrip-loss.csv"));
  update();
})();
