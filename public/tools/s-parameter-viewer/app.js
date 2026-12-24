/* S-parameter (Touchstone) viewer */
(function () {
  "use strict";
  const { $, h, form, toolbar, big, rows, msg, asText, sig, eng, engs, save } = UI, T = E101TS, R = E101RF, C0 = 299792458;
  const MAX = 3, DASH = [null, "7 4", "2 4"], LINE = ["solid", "dashed", "dotted"];
  let files = [], pick = ["11", "21"], errors = [];

  /* ------------------------------------------------ example data */
  const grid = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
  function filter(name, f0, q, snap) {
    const d = R.design({ type: "BP", kind: "chebyshev", N: 3, ripple: 0.1, f0, bw: 200e6, r0: 50, first: "series" }), f = grid(5e6, 2e9, 800);
    if (snap) d.el.forEach(e => { e.L *= 1.03; });
    return { name, n: 2, z0: 50, f, notes: [], s: f.map(x => { const s = R.sparam(d, x, q, q * 5); return [s.s11, s.s21, s.s21, s.s22]; }) };
  }
  const EX = {
    filter: () => [filter("Filter-simulated.s2p", 1e9, 120), filter("Filter-measured-example.s2p", 1.004e9, 55, true)],
    trace: () => [{ ...T.lines([{ z: 50, len: 0.03, ee: 3.2, dbm: 3 }, { z: 38, len: 0.012, ee: 3.4, dbm: 4 }, { z: 50, len: 0.03, ee: 3.2, dbm: 3 }, { z: 62, len: 0.015, ee: 3, dbm: 3 }, { z: 50, len: 0.02, ee: 3.2, dbm: 3 }], grid(10e6, 20e9, 1000), 50), name: "Trace-with-two-faults.s2p" }]
  };

  /* ------------------------------------------------ settings */
  const fields = [
    { id: "q", type: "select", label: "Chart shows", val: "db", opts: [["db", "Magnitude (dB)"], ["mag", "Magnitude (linear)"], ["vswr", "VSWR (S11, S22 …)"], ["ph", "Phase (degrees)"], ["un", "Phase, unwrapped"], ["gd", "Group delay"], ["re", "Resistance (S11, S22 …)"], ["im", "Reactance (S11, S22 …)"]] },
    { id: "mk", label: "Marker 1", unit: "GHz", val: 0, min: 0, max: 2000, help: "0 puts the marker at the best match." },
    { id: "mk2", label: "Marker 2", unit: "GHz, 0 = off", val: 0, min: 0, max: 2000 },
    { id: "lim", label: "Match limit", unit: "dB", val: -10, min: -60, max: -1, chips: [["−10 dB", -10], ["−15 dB", -15], ["−20 dB", -20]] },
    { id: "f1", label: "Chart start", unit: "GHz, 0 = file", val: 0, min: 0, max: 2000, more: true },
    { id: "f2", label: "Chart stop", unit: "GHz, 0 = file", val: 0, min: 0, max: 2000, more: true },
    { id: "z0", label: "Show at reference impedance", unit: "Ω, 0 = file", val: 0, min: 0, max: 1000, chips: [["File", 0], ["50 Ω", 50], ["75 Ω", 75]], more: true },
    { id: "ee", label: "Effective permittivity for distance", val: 3.2, min: 1, max: 40, help: "For the time-domain chart. Use 3 to 3.5 for microstrip on FR-4.", more: true }
  ];
  const fm = form($("#inputs"), fields, () => update());
  const c1 = Charts.chart($("#c-main")), c2 = Charts.chart($("#c-tdr")), sm = Charts.smith($("#smith"));

  /* ------------------------------------------------ files */
  async function load(list) {
    errors = [];
    const good = [];
    for (const f of [...list].slice(0, 12)) {
      try {
        if (f.size > 40e6) throw new Error("The file is larger than 40 MB.");
        good.push(T.parse(await f.text(), f.name));
      } catch (e) { errors.push(`${f.name}: ${e.message}`); }
    }
    if (good.length) {
      if (files.example) files = [];
      const all = [...files, ...good]; if (all.length > MAX) errors.push(`The tool shows ${MAX} files at the same time. It keeps the newest ${MAX}.`);
      files = all.slice(-MAX); fit();
    }
    list_(); update();
  }
  function fit() { // keep the selected parameters valid for the new files
    const n = Math.max(...files.map(f => f.n));
    pick = pick.filter(p => +p[0] <= n && +p[1] <= n); if (!pick.length) pick = n > 1 ? ["11", "21"] : ["11"];
    Object.assign(fm.st, { mk: 0, mk2: 0, f1: 0, f2: 0 }); fm.refresh();
  }
  function example(k) { files = EX[k](); files.example = true; errors = []; fit(); list_(); update(); }
  function list_() {
    $("#files").replaceChildren(...files.map((f, i) => h("li", {}, h("i", { style: `border-top-style:${LINE[i]}` }), h("span", {}, h("b", { text: f.name }), h("small", { text: `${f.n} port${f.n > 1 ? "s" : ""}, ${f.f.length} points, ${engs(f.f[0], "Hz", 3)} to ${engs(f.f[f.f.length - 1], "Hz", 3)}` })),
      h("button", { class: "btn sm", type: "button", text: "Remove", "aria-label": "Remove " + f.name, onclick: () => { const ex = files.example; files = files.filter(x => x !== f); files.example = ex; if (files.length) fit(); list_(); update(); } }))));
  }
  const drop = $("#drop"), inp = $("#file");
  inp.addEventListener("change", () => { load(inp.files); inp.value = ""; });
  for (const n of ["dragover", "dragleave", "drop"]) document.addEventListener(n, e => { e.preventDefault(); drop.classList.toggle("over", n === "dragover"); if (n === "drop" && e.dataTransfer.files.length) load(e.dataTransfer.files); });
  $("#ex").append(...[["Filter: simulation and measurement", "filter"], ["Trace with two impedance faults", "trace"]].map(([t, k]) => h("button", { type: "button", text: t, onclick: () => example(k) })));

  /* ------------------------------------------------ charts */
  const name = p => "S" + p, refl = p => p[0] === p[1];
  const QTY = {
    db: ["Magnitude (dB)", (f, v) => v.map(x => Math.max(-120, T.db(x)))], mag: ["Magnitude", (f, v) => v.map(R.abs)],
    vswr: ["VSWR", (f, v) => v.map(x => { const a = R.abs(x); return a < 1 ? (1 + a) / (1 - a) : NaN; }), refl], ph: ["Phase (degrees)", (f, v) => v.map(x => R.arg(x) * 180 / Math.PI)], un: ["Phase (degrees)", (f, v) => T.phase(v)],
    gd: ["Group delay (ns)", (f, v) => T.groupDelay(f, v).map(x => x * 1e9)], re: ["Resistance (Ω)", (f, v, z) => v.map(x => imp(x, z)[0]), refl], im: ["Reactance (Ω)", (f, v, z) => v.map(x => imp(x, z)[1]), refl]
  };
  const imp = (g, z) => R.mul([z, 0], R.div([1 + g[0], g[1]], [1 - g[0], -g[1]]));
  const zs = ([r, x]) => `${sig(r, 3)} ${x < -5e-4 ? "−" : "+"} j${Math.abs(x) < 5e-4 ? "0" : sig(Math.abs(x), 3)}`;

  function params() {
    const n = Math.max(...files.map(f => f.n)), all = [];
    for (let i = 1; i <= Math.min(n, 8); i++) for (let j = 1; j <= Math.min(n, 8); j++) all.push(`${i}${j}`);
    $("#params").replaceChildren(...all.map(p => { const k = pick.indexOf(p); return h("button", { type: "button", "aria-pressed": String(k >= 0), text: name(p), onclick: () => {
      if (k >= 0) { if (pick.length > 1) pick.splice(k, 1); } else { pick.push(p); if (pick.length > 4) pick.shift(); }
      update();
    } }); }));
  }
  function update() {
    const has = files.length > 0, q = fm.st;
    $("#out").hidden = !has; $("#pbox").hidden = !has;
    if (!has) { msg($("#status"), errors.length ? "bad" : "warn", errors.join(" ") || "Open a Touchstone file, or select an example."); return; }
    params();
    const D = files.map(f => q.z0 ? T.renorm(f, q.z0) : f), d = D[0], cnt = p => +p[0] <= d.n && +p[1] <= d.n;
    const f1 = q.f1 * 1e9 || Math.min(...D.map(x => x.f[0])), f2 = q.f2 * 1e9 || Math.max(...D.map(x => x.f[x.f.length - 1]));
    const rp = pick.find(p => refl(p) && cnt(p)) || "11", s11 = T.col(d, +rp[0], +rp[1]), y11 = s11.map(T.db), inr = d.f.map((x, i) => i).filter(i => d.f[i] >= f1 && d.f[i] <= f2);
    if (f2 <= f1 || inr.length < 2) { msg($("#status"), "bad", "The chart range has no data. Change the chart start or stop."); $("#out").hidden = true; return; }
    const best = inr.reduce((a, i) => y11[i] < y11[a] ? i : a, inr[0]), mk = [q.mk ? q.mk * 1e9 : d.f[best], q.mk2 * 1e9].filter(Boolean);
    /* results */
    const v1 = T.at(d.f, s11, mk[0]), bm = T.band(d.f, y11, best, q.lim, true), tp = pick.find(p => !refl(p) && cnt(p)), items = [];
    const g1 = v1 ? R.abs(v1) : NaN;
    items.push([`${name(rp)} at marker 1`, v1 ? sig(T.db(v1), 4) : "–", "dB", `${engs(mk[0], "Hz", 5)}, VSWR ${g1 < 1 ? sig((1 + g1) / (1 - g1), 3) : "–"}`]);
    items.push([`Match better than ${sig(q.lim, 3)} dB`, ...(bm ? eng(bm.hi - bm.lo, "Hz", 4) : ["None", ""]), bm ? `${engs(bm.lo, "Hz", 4)} to ${engs(bm.hi, "Hz", 4)}${bm.open ? ", to the end of the data" : ""}` : `best value is ${sig(y11[best], 3)} dB`]);
    if (tp) {
      const v = T.col(d, +tp[0], +tp[1]), y = v.map(T.db), pk = inr.reduce((a, i) => y[i] > y[a] ? i : a, inr[0]), b = T.band(d.f, y, pk, y[pk] - 3.0103, false), v2 = T.at(d.f, v, mk[0]);
      items.push([`${name(tp)} at marker 1`, v2 ? sig(T.db(v2), 4) : "–", "dB", `highest value ${sig(y[pk], 3)} dB at ${engs(d.f[pk], "Hz", 4)}`], [`−3 dB band of ${name(tp)}`, ...eng(b.hi - b.lo, "Hz", 4), `${engs(b.lo, "Hz", 4)} to ${engs(b.hi, "Hz", 4)}${b.open ? ", to the end of the data" : ""}`]);
    } else if (v1) items.push([`Impedance at marker 1`, zs(imp(v1, d.z0)), "Ω", ""]);
    big($("#big"), items);
    /* status */
    const ck = d.check || (files[0].check = T.checks(d)), notes = [...errors, ...files.flatMap(f => f.notes)];
    if (ck.gain > 1.005) notes.push(`The first file has gain: the largest value is ${sig(20 * Math.log10(ck.gain), 3)} dB. This is correct for an amplifier. For a passive part, examine the calibration.`);
    msg($("#status"), errors.length ? "bad" : notes.length ? "warn" : "ok", notes.join(" ") || (files.example ? "This is example data. Open your own file to replace it." : "The file is read correctly. It stays on your device."));
    /* main chart */
    const [ylab, fn, only] = QTY[q.q], u = f2 >= 1e9 ? [1e9, "GHz"] : f2 >= 1e6 ? [1e6, "MHz"] : [1e3, "kHz"], ps = pick.filter(p => !only || only(p)), use = ps.length ? ps : [rp], ser = [];
    const short = f => f.name.length > 26 ? f.name.slice(0, 23) + "…" : f.name;
    use.forEach((p, k) => D.forEach((x, i) => { if (+p[0] <= x.n && +p[1] <= x.n) ser.push({ name: name(p) + (D.length > 1 ? ", " + short(x) : ""), x: x.f.map(a => a / u[0]), y: fn(x.f, T.col(x, +p[0], +p[1]), x.z0), c: k + 1, dash: DASH[i] }); }));
    const lim = { db: { max: Math.max(6, ...ser.map(s => Math.max(...s.y) + 6)), min: Math.max(-100, Math.min(-30, ...ser.map(s => Math.min(...s.y) - 3))) }, vswr: { min: 1, max: 6 }, re: { min: 0, max: 5 * d.z0 }, im: { min: -4 * d.z0, max: 4 * d.z0 }, mag: { min: 0 } }[q.q] || {};
    if (q.q === "gd") { const a = ser.flatMap(s => s.y).filter(isFinite).sort((x, y) => x - y); lim.min = Math.min(0, a[Math.floor(a.length * 0.02)]); lim.max = a[Math.floor(a.length * 0.98)] * 1.25 || 1; }
    c1.set({ height: 360, x: { label: `Frequency (${u[1]})`, min: f1 / u[0], max: f2 / u[0] }, y: { label: ylab, tip: v => sig(v, 4), ...lim }, series: ser, h: q.q === "db" ? [{ y: q.lim, label: "Match limit" }] : [], v: mk.map((m, i) => ({ x: m / u[0], label: "Marker " + (i + 1) })), band: bm && q.q === "db" ? [{ x0: bm.lo / u[0], x1: bm.hi / u[0] }] : [] });
    /* markers */
    const head = ["Marker", "Parameter", "dB", "Angle", "Impedance", ...(D.length > 1 ? ["File"] : [])];
    $("#marks").replaceChildren(h("thead", {}, h("tr", {}, ...head.map((t, i) => h("th", { class: i > 1 && i < 5 ? "n" : null, text: t })))), h("tbody", {}, ...mk.flatMap((m, i) => pick.flatMap(p => D.map(x => {
      const v = +p[0] <= x.n && +p[1] <= x.n ? T.at(x.f, T.col(x, +p[0], +p[1]), m) : null;
      return v && h("tr", {}, h("td", { text: `${i + 1}: ${engs(m, "Hz", 5)}` }), h("td", { text: name(p) }), h("td", { class: "n", text: sig(T.db(v), 4) }), h("td", { class: "n", text: sig(R.arg(v) * 180 / Math.PI, 4) + "°" }), h("td", { class: "n", text: refl(p) ? zs(imp(v, x.z0)) + " Ω" : "–" }), D.length > 1 ? h("td", { text: short(x) }) : null);
    }).filter(Boolean)))));
    /* Smith chart: reflection parameters only */
    const sp = pick.filter(refl), sh = sp.length ? sp : [rp], paths = [], marks = [];
    sh.forEach((p, k) => D.forEach((x, i) => { if (+p[0] > x.n) return; const v = T.col(x, +p[0], +p[1]); paths.push({ pts: v.filter((_, j) => x.f[j] >= f1 && x.f[j] <= f2), c: pick.indexOf(p) + 1 || k + 1, w: 0.011, dash: i ? (i === 1 ? ".035 .02" : ".01 .02") : null }); if (!i) mk.forEach((m, j) => { const g = T.at(x.f, v, m); if (g) marks.push({ g, c: pick.indexOf(p) + 1 || k + 1, label: k ? "" : String(j + 1) }); }); }));
    sm.set({ z0: d.z0, vswr: (1 + 10 ** (q.lim / 20)) / (1 - 10 ** (q.lim / 20)), paths, marks });
    /* time domain */
    const td = D.map(x => T.tdr(x.f, T.col(x, Math.min(+rp[0], x.n), Math.min(+rp[0], x.n)), x.z0)), mmPer = C0 / Math.sqrt(q.ee) / 2 * 1e3; let end = 0;
    D.forEach((x, i) => { const t = td[i], tail = t.z[t.z.length - 1]; let e = t.z.length - 1; while (e > 0 && Math.abs(t.z[e] - tail) < 0.02 * x.z0) e--; end = Math.max(end, t.t[e] * 1.25); });
    end = Math.min(Math.max(end, td[0].rise * 6), td[0].t[td[0].t.length - 1]);
    const vis = td.flatMap(t => t.z.filter((_, i) => t.t[i] <= end)), hi = Math.min(4 * d.z0, Math.max(...vis, d.z0 * 1.2) * 1.05), lo = Math.max(0, Math.min(...vis, d.z0 * 0.8) * 0.95);
    c2.set({ height: 280, x: { label: `Distance (mm), for εeff = ${sig(q.ee, 3)}`, min: -td[0].rise * mmPer * 1.5, max: end * mmPer }, y: { label: "Impedance (Ω)", min: lo, max: hi, tip: v => sig(v, 4) }, series: td.map((t, i) => ({ name: D.length > 1 ? short(D[i]) : name(rp), x: t.t.map(a => a * mmPer), y: t.z, c: 1, dash: DASH[i] })), h: [{ y: d.z0, label: `${sig(d.z0, 3)} Ω` }] });
    const block = Math.abs(td[0].dc) > 0.9; $("#c-tdr").hidden = block;
    $("#tdr-note").textContent = block ? "This part blocks or shorts the lowest frequencies, for example a filter or an antenna. An impedance profile along the line is then not useful. Select the trace example to see this chart." : (td[0].lowpass ? "" : "This file starts at a high frequency, so this chart is not reliable. ") + `The smallest detail that the chart shows is about ${sig(td[0].rise * mmPer, 2)} mm. Wide-band data that starts near 0 Hz gives the best result. After a large fault, the values behind it are less accurate.`;
    /* details */
    const m0 = d.s[d.f.reduce((a, x, i) => Math.abs(x - mk[0]) < Math.abs(d.f[a] - mk[0]) ? i : a, 0)], K = d.n === 2 ? T.rollett(m0) : null;
    rows($("#rows"), [["File", short(d)], ["Ports", String(d.n)], ["Reference impedance", sig(files[0].z0, 4) + (q.z0 ? `, shown at ${sig(q.z0, 4)}` : ""), "Ω"], ["Frequency points", String(d.f.length)], ["Average step", ...eng((d.f[d.f.length - 1] - d.f[0]) / (d.f.length - 1), "Hz", 4)], ["Passive", ck.gain <= 1.005 ? "Yes" : "No"], d.n > 1 ? ["Reciprocal (S21 = S12)", ck.rec < 0.02 ? "Yes" : "No"] : null, d.n === 2 ? ["Stability factor K at marker 1", K === Infinity || K > 999 ? "> 999" : sig(K, 3)] : null]);
  }
  $("#x-csv").addEventListener("click", () => files.length && c1.csv("s-parameters.csv"));
  $("#x-snp").addEventListener("click", () => { if (!files.length) return; const d = fm.st.z0 ? T.renorm(files[0], fm.st.z0) : files[0]; save(d.name.replace(/\.\w+$/, "") + `-${d.z0}ohm.s${d.n}p`, T.write(d)); });
  toolbar($("#bar"), { forms: () => [fm], linkMsg: "Link copied. It keeps the settings, but not your files.", text: () => asText("S-parameters, electronics101.online", $("#rows"), $("#big")), reset: () => { pick = ["11", "21"]; fm.reset(); } });
  const keep = { ...fm.st }; example("filter"); if (keep.mk || keep.mk2 || keep.f1 || keep.f2) fm.set(keep);
})();
