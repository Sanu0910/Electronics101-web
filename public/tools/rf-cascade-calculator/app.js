/* RF cascade: gain, noise figure, IP3, P1dB and dynamic range */
(function () {
  "use strict";
  const { $, h, form, toolbar, big, rows, msg, asText, sig, engs, save, setQuery } = UI, Y = E101Sys;
  // [name, gain, NF, OIP3, OP1dB]; null = ideal
  const SETS = {
    rx: ["Receiver, 2.4 GHz", [["Band filter", -1.5, 1.5, null, null], ["LNA", 18, 0.8, 32, 18], ["Image filter", -2, 2, null, null], ["Mixer", -7, 7.5, 12, 2], ["IF filter", -3, 3, null, null], ["IF amplifier", 25, 3, 35, 20]]],
    cable: ["LNA after a long cable", [["Cable, 20 m", -6, 6, null, null], ["LNA", 18, 0.8, 32, 18], ["Mixer", -7, 7.5, 12, 2], ["IF amplifier", 25, 3, 35, 20]]],
    mast: ["LNA before the cable", [["LNA", 18, 0.8, 32, 18], ["Cable, 20 m", -6, 6, null, null], ["Mixer", -7, 7.5, 12, 2], ["IF amplifier", 25, 3, 35, 20]]],
    sat: ["Satellite LNB, 12 GHz", [["Waveguide", -0.1, 0.1, null, null], ["LNA 1", 12, 0.5, 14, 4], ["LNA 2", 12, 1, 18, 8], ["Filter", -2, 2, null, null], ["Mixer", -6, 7, 10, 0], ["IF amplifier", 40, 3, 25, 12]]]
  };
  const make = r => ({ name: r[0], g: r[1], nf: r[2], oip3: r[3], op1: r[4], on: true });
  let st = [], C = null, tm = 0;
  const enc = v => v.map(s => [encodeURIComponent(s.name).replace(/[~!]/g, c => c === "~" ? "%7E" : "%21"), s.g, s.nf, s.oip3 ?? "x", s.op1 ?? "x", s.on ? 1 : 0].join("~")).join("!");
  const DEF = enc(SETS.rx[1].map(make));
  function fromUrl() {
    const q = new URLSearchParams(location.search).get("st"); if (!q) return null;
    try {
      const v = q.split("!").slice(0, 20).map(x => { const [n, g, nf, a, b, on] = x.split("~"), z = y => y === "x" ? null : +y; return { name: decodeURIComponent(n).slice(0, 40), g: +g, nf: +nf, oip3: z(a), op1: z(b), on: on !== "0" }; });
      return v.every(s => [s.g, s.nf, s.oip3 ?? 0, s.op1 ?? 0].every(y => isFinite(y) && Math.abs(y) <= 200) && s.nf >= 0) ? v : null;
    } catch { return null; }
  }
  st = fromUrl() || SETS.rx[1].map(make);

  const fm = form($("#inputs"), [
    { id: "pin", label: "Input signal", unit: "dBm", val: -80, min: -200, max: 60, slider: [-130, 20] },
    { id: "bw", label: "Bandwidth", unit: "MHz", val: 20, min: 0.000001, max: 100000, chips: [["25 kHz", 0.025], ["200 kHz", 0.2], ["20 MHz", 20], ["100 MHz", 100]] },
    { id: "snr", label: "Signal-to-noise ratio that you need", unit: "dB", val: 10, min: -30, max: 60, help: "For the sensitivity. Your modulation sets this value." },
    { id: "ta", label: "Noise temperature at the input", unit: "K", val: 290, min: 0, max: 100000, chips: [["290 K", 290], ["Sky, 50 K", 50]], more: true }
  ], () => update());
  $("#sets").append(...Object.values(SETS).map(([t, v]) => h("button", { type: "button", text: t, onclick: () => { st = v.map(make); table(); update(); } })));
  const c1 = Charts.chart($("#c-lev")), c2 = Charts.chart($("#c-nf"));

  function num(s, k, label, opt) {
    const e = h("input", { type: "number", step: "any", value: s[k] ?? "", placeholder: opt ? "ideal" : null, "aria-label": `${label}, ${s.name}`, oninput: () => {
      const t = e.value.trim(), v = parseFloat(t), ok = (opt && t === "") || (isFinite(v) && Math.abs(v) <= 200 && !(k === "nf" && v < 0));
      e.setAttribute("aria-invalid", String(!ok)); if (!ok) return;
      s[k] = t === "" ? null : v;
      if (k === "g" && v < 0 && s.passive) { s.nf = -v; nf.value = s.nf; } // a passive part: noise figure = loss
      update();
    } });
    let nf = null; e.link = x => { nf = x; }; return e;
  }
  function table() {
    st.forEach(s => { s.passive = s.g < 0 && Math.abs(s.nf + s.g) < 1e-9; });
    $("#stages").replaceChildren(...st.map((s, i) => {
      const g = num(s, "g", "Gain in dB"), nf = num(s, "nf", "Noise figure in dB"); g.link(nf);
      nf.addEventListener("input", () => { s.passive = s.g < 0 && Math.abs(s.nf + s.g) < 1e-9; });
      const move = d => { [st[i], st[i + d]] = [st[i + d], st[i]]; table(); update(); };
      return h("tr", {},
        h("td", {}, h("input", { type: "checkbox", checked: s.on, "aria-label": `Use ${s.name}`, onchange: e => { s.on = e.target.checked; update(); } })),
        h("td", {}, h("input", { type: "text", value: s.name, maxlength: 40, "aria-label": `Name of stage ${i + 1}`, oninput: e => { s.name = e.target.value; update(); } })),
        h("td", {}, g), h("td", {}, nf), h("td", {}, num(s, "oip3", "Output IP3 in dBm", true)), h("td", {}, num(s, "op1", "Output P1dB in dBm", true)),
        h("td", { class: "acts" }, h("button", { class: "btn sm", type: "button", text: "↑", disabled: i === 0, "aria-label": `Move ${s.name} up`, onclick: () => move(-1) }), h("button", { class: "btn sm", type: "button", text: "↓", disabled: i === st.length - 1, "aria-label": `Move ${s.name} down`, onclick: () => move(1) }), h("button", { class: "btn sm", type: "button", text: "Remove", "aria-label": `Remove ${s.name}`, onclick: () => { st.splice(i, 1); table(); update(); } })));
    }));
    $("#add").disabled = st.length >= 20;
  }
  $("#add").addEventListener("click", () => { st.push(make(["Stage " + (st.length + 1), 10, 3, 30, 15])); table(); update(); });
  const fin = (v, n) => isFinite(v) ? sig(v, n || 4) : "No limit";

  function update() {
    const q = fm.st, use = st.filter(s => s.on);
    clearTimeout(tm); tm = setTimeout(() => setQuery(p => { const v = enc(st); if (v === DEF) p.delete("st"); else p.set("st", v); }), 250);
    $("#out").hidden = !use.length;
    if (!use.length) { msg($("#status"), "warn", "Add a stage, or select one."); return; }
    const c = C = Y.cascade(use, { pin: q.pin, bw: q.bw * 1e6, temp: q.ta, snr: q.snr }), E = c.stages;
    big($("#big"), [["Total gain", sig(c.gain, 4), "dB"], ["Noise figure", sig(c.nf, 3), "dB", `${sig(c.te, 3)} K noise temperature`], ["Input IP3", fin(c.iip3, 3), isFinite(c.iip3) ? "dBm" : "", isFinite(c.oip3) ? `output IP3 ${sig(c.oip3, 3)} dBm` : ""], ["Sensitivity", sig(c.mds, 4), "dBm", `for ${sig(q.snr, 3)} dB signal-to-noise`]]);
    // which stage is the problem?
    const top = a => a.indexOf(Math.max(...a)), n = top(c.noiseShare), m = top(c.imShare), over = use.findIndex((s, i) => s.op1 != null && E[i].sig > s.op1);
    if (over >= 0) msg($("#status"), "bad", `“${use[over].name}” is overdriven. Its output is ${sig(E[over].sig, 3)} dBm, and its P1dB is ${sig(use[over].op1, 3)} dBm.`);
    else if (c.snr < q.snr) msg($("#status"), "warn", `The signal is too weak. The signal-to-noise ratio is ${sig(c.snr, 3)} dB and you need ${sig(q.snr, 3)} dB.`);
    else msg($("#status"), "ok", `The signal-to-noise ratio is ${sig(c.snr, 3)} dB.` + (c.noiseShare[n] ? ` “${use[n].name}” adds most of the noise.` : "") + (isFinite(c.iip3) ? ` “${use[m].name}” sets most of the IP3 limit.` : ""));
    const X = [0, ...use.map((_, i) => i + 1)], lab = v => Number.isInteger(+v.toFixed(6)) ? (v < 0.5 ? "In" : (use[Math.round(v) - 1] || { name: "" }).name.slice(0, 13)) : "", tip = v => v < 0.5 ? "Input" : "After " + (use[Math.round(v) - 1] || {}).name;
    const fx = { label: "Signal path", min: 0, max: use.length, fmt: lab, tip }, nin = Y.dB(Y.KB * Math.max(q.ta, 1e-3) * q.bw * 1e9);
    c1.set({ height: 320, x: fx, y: { label: "Level (dBm)", tip: v => sig(v, 4) + " dBm" }, series: [{ name: "Signal", x: X, y: [q.pin, ...E.map(e => e.sig)], c: 1 }, { name: "Noise", x: X, y: [nin, ...E.map(e => e.noise)], c: 2 }, ...(use.some(s => s.op1 != null) ? [{ name: "P1dB of the stage", x: X, y: [NaN, ...use.map(s => s.op1 ?? NaN)], c: 3, dash: "6 4" }] : [])] });
    c2.set({ height: 260, x: fx, y: { label: "Decibels", tip: v => sig(v, 3) + " dB" }, series: [{ name: "Noise figure up to this point", x: X, y: [0, ...E.map(e => e.nf)], c: 2 }, { name: "Gain up to this point", x: X, y: [0, ...E.map(e => e.g)], c: 1 }] });
    const bar = v => h("td", {}, h("div", { class: "share" }, h("i", { style: `width:${Math.max(v * 100, 0.5).toFixed(1)}%` }), h("span", { class: "mono", text: v < 0.001 ? "< 0.1 %" : sig(v * 100, 3) + " %" })));
    $("#share").replaceChildren(...use.map((s, i) => h("tr", {}, h("td", { text: s.name }), bar(c.noiseShare[i]), bar(c.imShare[i]), h("td", { class: "n", text: s.op1 == null ? "–" : sig(s.op1 - E[i].sig, 3) + " dB" }))));
    rows($("#rows"), [["Signal at the output", sig(E[E.length - 1].sig, 4), "dBm"], ["Noise at the output", sig(E[E.length - 1].noise, 4), "dBm"], ["Noise floor at the input", sig(c.floor, 4), "dBm"], ["Thermal noise kTB at 290 K", sig(c.ktb, 4), "dBm"], ["Signal-to-noise ratio", sig(c.snr, 4), "dB"], ["Spurious-free dynamic range", fin(c.sfdr, 3), isFinite(c.sfdr) ? "dB" : ""], ["Input P1dB, estimate", fin(c.ip1, 3), isFinite(c.ip1) ? "dBm" : ""], ["Bandwidth", engs(q.bw * 1e6, "Hz", 4)]]);
  }
  $("#csv").addEventListener("click", () => {
    const q = v => `"${String(v).replace(/"/g, '""').replace(/^([=+@-])/, "'$1")}"`, use = st.filter(s => s.on); if (!C || !use.length) return;
    save("rf-cascade.csv", [["Stage", "Gain dB", "NF dB", "OIP3 dBm", "OP1dB dBm", "Total gain dB", "Total NF dB", "Total IIP3 dBm", "Signal dBm", "Noise dBm"].join(","), ...use.map((s, i) => { const e = C.stages[i]; return [q(s.name), s.g, s.nf, s.oip3 ?? "", s.op1 ?? "", ...[e.g, e.nf, isFinite(e.iip3) ? e.iip3 : "", e.sig, e.noise].map(v => v === "" ? "" : v.toFixed(3))].join(","); })].join("\n"), "text/csv");
  });
  toolbar($("#bar"), { forms: () => [fm], text: () => asText("RF cascade, electronics101.online", $("#rows"), $("#big")) + "\n" + st.filter(s => s.on).map((s, i) => `${i + 1}. ${s.name}: ${s.g} dB, NF ${s.nf} dB, OIP3 ${s.oip3 ?? "ideal"}, OP1dB ${s.op1 ?? "ideal"}`).join("\n"), reset: () => { st = SETS.rx[1].map(make); table(); fm.reset(); } });
  table(); update();
})();
