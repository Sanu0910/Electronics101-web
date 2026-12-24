/* Wilkinson divider, branch-line and rat-race coupler designer */
(function () {
  "use strict";
  const { $, h, s, form, toolbar, big, rows, msg, asText, sig, engs, tabs, save } = UI, F = E101Field, K = E101Cpl, R = E101RF, M = XS.MATERIALS;
  const TYPES = { wilkinson: "Wilkinson divider", branch: "Branch-line coupler", ratrace: "Rat-race coupler" };
  const PORT = { wilkinson: ["input", "output", "output"], branch: ["input", "through", "coupled", "isolated"], ratrace: ["sum", "output", "output", "difference"] };
  let type = "wilkinson", N = null, P = null, SW = null;
  const fields = [
    { id: "f", label: "Centre frequency", unit: "GHz", val: 2.4, min: 0.01, max: 100, slider: [0.3, 30, true] },
    { id: "k", label: "Power of port 2 relative to port 3", unit: "dB", val: 0, min: -10, max: 10, slider: [-6, 6], chips: [["Equal", 0], ["+3 dB", 3], ["+6 dB", 6]] },
    { id: "mat", type: "select", label: "Board material", val: "ro4003c", opts: [...M.map(m => [m.id, `${m.name} (εr ${m.er})`]), ["custom", "Custom material"]] },
    { id: "h", label: "Board thickness h", len: true, val: 0.508, min: 0.02, max: 10, slider: [0.1, 3.2, true] },
    { id: "loss", type: "check", label: "Include the loss of the lines", val: true },
    { id: "er", label: "Relative permittivity εr", val: 3.38, min: 1.01, max: 40, more: true },
    { id: "tand", label: "Loss tangent tan δ", val: 0.0027, min: 0, max: 0.5, more: true },
    { id: "t", label: "Copper thickness", unit: "µm", val: 35, min: 1, max: 300, more: true },
    { id: "z0", label: "System impedance Z₀", unit: "Ω", val: 50, min: 10, max: 200, more: true },
    { id: "lim", label: "Limit for match and isolation", unit: "dB", val: -20, min: -50, max: -5, more: true }
  ];
  const fm = form($("#inputs"), fields, () => update(), { link: (q, id) => {
    if (id === "mat") { const m = M.find(x => x.id === q.mat); if (m) Object.assign(q, { er: m.er, tand: m.tand, h: m.h }); }
    else if (id === "er" || id === "tand") q.mat = "custom";
  } });
  const c1 = Charts.chart($("#c-s")), c2 = Charts.chart($("#c-p")), c3 = Charts.chart($("#c-ph"));

  /* ------------------------------------------------ layout drawing, to scale */
  function draw() {
    const g = [], L = N.lines, U = v => fm.len(v, 3).join(" "), w0 = P.w0, ext = Math.max(w0 * 2.2, L[0].mm * 0.35), txt = [];
    const line = (d, w) => g.push({ d, w }), T = (x, y, t, a, c) => txt.push([x, y, t, a || "middle", c]);
    let box; const sc = L[0].mm / 15;
    if (type === "wilkinson") {
      const r = L[0].mm / Math.PI, ra = L[1].mm / Math.PI, gap = Math.max(w0 * 0.8, r * 0.28), a0 = Math.asin(Math.min(0.9, gap / r)); // two arcs with a gap at the right for the resistor
      const arc = (rr, up, w) => { const x1 = rr * Math.cos(a0), y1 = rr * Math.sin(a0) * (up ? -1 : 1); line(`M${-rr} 0A${rr} ${rr} 0 0 ${up ? 1 : 0} ${x1} ${y1}`, w); return [x1, y1]; };
      const p2 = arc(r, true, L[0].w), p3 = arc(ra, false, L[1].w); line(`M${-r - ext} 0H${-r}`, w0);
      const out = (p, i, sg) => { const tr = L[i + 2]; let x = p[0], y = p[1]; if (tr) { line(`M${x} ${y}V${y + sg * r * 0.55}H${x + tr.mm}`, tr.w); y += sg * r * 0.55; x += tr.mm; } else { line(`M${x} ${y}V${y + sg * r * 0.55}`, w0); y += sg * r * 0.55; } line(`M${x} ${y}h${ext}`, w0); return [x + ext, y]; };
      const o2 = out(p2, 0, -1), o3 = out(p3, 1, 1); g.push({ r: [p2[0], (p2[1] + p3[1]) / 2, Math.max(sc * 0.9, w0 * 0.5), p3[1] - p2[1]] });
      T(-r - ext, -w0 / 2 - sc * 0.6, "1", "start"); T(o2[0], o2[1] - w0 / 2 - sc * 0.6, "2", "end"); T(o3[0], o3[1] + w0 / 2 + sc * 1.7, "3", "end");
      T(p2[0] + sc * 1.3, sc * 0.4, `${sig(N.res[0].r, 3)} Ω`, "start"); T(-r * 0.05, 0, `${sig(L[0].z, 3)} Ω`, "middle", 1);
      box = [-r - ext - sc, Math.min(o2[1], -r) - w0 - sc * 2, Math.max(o2[0], o3[0]) + sc, Math.max(o3[1], ra) + w0 + sc * 2.6];
    } else if (type === "branch") {
      const a = L[0].mm, b = L[2].mm; line(`M${-ext} 0H0`, w0); line(`M${a} 0h${ext}`, w0); line(`M${-ext} ${b}H0`, w0); line(`M${a} ${b}h${ext}`, w0);
      line(`M0 0H${a}`, L[0].w); line(`M0 ${b}H${a}`, L[1].w); line(`M0 0V${b}`, L[2].w); line(`M${a} 0V${b}`, L[3].w);
      const y = L[0].w / 2 + sc * 0.6; T(-ext, -w0 / 2 - sc * 0.6, "1", "start"); T(a + ext, -w0 / 2 - sc * 0.6, "2", "end"); T(a + ext, b + w0 / 2 + sc * 1.6, "3", "end"); T(-ext, b + w0 / 2 + sc * 1.6, "4", "start");
      T(a / 2, -y, `${sig(L[0].z, 3)} Ω`); T(a / 2, b / 2 + sc * 0.4, `${sig(L[2].z, 3)} Ω branches`);
      box = [-ext - sc, -L[0].w / 2 - sc * 2.6, a + ext + sc, b + L[0].w / 2 + sc * 2.8];
    } else {
      const r = L.reduce((x, l) => x + l.mm, 0) / (2 * Math.PI), at = d => [r * Math.cos(d * Math.PI / 180), -r * Math.sin(d * Math.PI / 180)];
      const seg = (a, b, w) => { const [x, y] = at(a), [u, v] = at(b); line(`M${x} ${y}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 0 : 1} ${u} ${v}`, w); };
      const pos = [120, 60, 180, 240]; // port 1 between the two outputs, 60 degrees apart = a quarter wave
      seg(120, 60, L[0].w); seg(120, 180, L[1].w); seg(180, 240, L[2].w); seg(240, 420, L[3].w);
      pos.forEach((d, i) => { const [x, y] = at(d), c = Math.cos(d * Math.PI / 180), n = -Math.sin(d * Math.PI / 180); line(`M${x} ${y}l${c * ext} ${n * ext}`, w0); T(x + c * (ext + sc * 1.1), y + n * (ext + sc * 1.1) + sc * 0.4, String(i + 1)); });
      T(0, -r * 0.06, `radius ${U(r)}`); T(0, r * 0.2, `${sig(L[0].z, 3)} Ω`); P.radius = r;
      const e = r + ext + sc * 2.4; box = [-e, -e, e, e];
    }
    const W = box[2] - box[0], H = box[3] - box[1], fs = Math.max(W, H * 1.4) / 30, svg = s("svg", { viewBox: `${box[0]} ${box[1]} ${W} ${H}`, role: "img", "aria-label": `Layout of the ${TYPES[type]}, drawn to scale` });
    svg.style.cssText = "max-height:380px;max-width:640px;margin:0 auto;background:var(--diel);border-radius:10px";
    for (const x of g) svg.append(x.d ? s("path", { d: x.d, fill: "none", stroke: "var(--copper)", "stroke-width": x.w }) : s("rect", { x: x.r[0] - x.r[2] / 2, y: x.r[1] - x.r[3] / 2, width: x.r[2], height: x.r[3], fill: "var(--field)", stroke: "var(--fg)", "stroke-width": fs * 0.12 }));
    for (const [x, y, t, a] of txt) { const e = s("text", { x, y, "text-anchor": a, "font-size": fs, "font-weight": 600, fill: "var(--fg)", stroke: "var(--diel)", "stroke-width": fs * 0.22, "paint-order": "stroke" }); e.textContent = t; svg.append(e); }
    $("#draw").replaceChildren(svg);
  }

  function update() {
    if (!N && !type) return;
    const q = fm.st, p = { h: q.h, t: q.t / 1e3, er: q.er, tand: q.tand, f: q.f, sigma: 5.8e7, rough: 0 };
    N = K.design(type, q.z0, q.k);
    const line = z => { const w = F.synth(z, p); if (!isFinite(w)) return null; const m = F.microstrip({ ...p, w }); return { w, mm: m.lg, dbl: m.a * m.lg / 1000 }; }, w0 = line(q.z0);
    const bad = N.lines.find(l => { const m = line(l.z); if (!m) return true; Object.assign(l, { w: m.w, mm: l.len * m.mm, loss: q.loss ? m.dbl : 0 }); return false; });
    $("#out").hidden = !!bad || !w0;
    if (bad || !w0) { msg($("#status"), "bad", `This board cannot make a line of ${sig(bad ? bad.z : q.z0, 3)} Ω. Use a smaller power difference or a different board.`); return; }
    P = { w0: w0.w }; draw();
    /* sweep */
    const r = Array.from({ length: 401 }, (_, i) => 0.5 + i / 400), x = r.map(v => v * q.f), db = v => Math.max(-70, 20 * Math.log10(Math.max(R.abs(v), 1e-9))), S = r.map(v => K.sparam(N, q.z0, v, 0)), w2 = type === "wilkinson" ? r.map(v => K.sparam(N, q.z0, v, 1)) : null;
    SW = { x, S, w2 };
    const c = S[200], iso = type === "wilkinson" ? w2.map(v => db(v[2])) : S.map(v => db(v[3])), s11 = S.map(v => db(v[0]));
    let a = 200, b = 200; const ok = i => s11[i] <= q.lim && iso[i] <= q.lim; if (ok(200)) { while (a > 0 && ok(a - 1)) a--; while (b < 400 && ok(b + 1)) b++; }
    const bw = (x[b] - x[a]) * 1e9, dp = (() => { let d = (R.arg(c[1]) - R.arg(c[2])) * 180 / Math.PI; d = ((d + 540) % 360) - 180; return Math.abs(Math.abs(d) - 180) < 0.05 ? 180 : d; })(), exl = -10 * Math.log10(R.abs(c[1]) ** 2 + R.abs(c[2]) ** 2);
    big($("#big"), [["Port 2", sig(db(c[1]), 3), "dB", PORT[type][1] + (type === "wilkinson" ? " 1" : "")], ["Port 3", sig(db(c[2]), 3), "dB", PORT[type][2] + (type === "wilkinson" ? " 2" : "")], ["Phase, port 2 to port 3", sig(Math.abs(dp) < 0.05 ? 0 : dp, 3), "°"], ["Bandwidth", ...engsplit(bw), `match and isolation better than ${sig(q.lim, 3)} dB${a === 0 || b === 400 ? ", or more" : ""}`]]);
    const thin = Math.min(...N.lines.map(l => l.w)), wide = Math.max(...N.lines.map(l => l.w / l.mm * l.len * 4));
    msg($("#status"), thin < 0.1 || wide > 0.55 ? "warn" : "ok", thin < 0.1 ? `The narrowest line is ${fm.len(thin, 3).join(" ")}. Many manufacturers cannot make it. Use a thicker board.` : wide > 0.55 ? "The lines are wide in comparison with their length, so the junctions have a large effect. Use a thinner board, and simulate the layout." : "All line widths are practical. Simulate the layout to include the junctions.");
    $("#lines").replaceChildren(...N.lines.map(l => h("tr", {}, h("td", { text: l.name }), h("td", { class: "n", text: sig(l.z, 4) + " Ω" }), h("td", { class: "n", text: fm.len(l.w, 4).join(" ") }), h("td", { class: "n", text: fm.len(l.mm, 4).join(" ") }), h("td", { class: "n", text: l.len === 0.25 ? "λ/4" : "3λ/4" }))), h("tr", {}, h("td", { text: "Port lines" }), h("td", { class: "n", text: sig(q.z0, 4) + " Ω" }), h("td", { class: "n", text: fm.len(w0.w, 4).join(" ") }), h("td", { class: "n", text: "any" }), h("td", { class: "n", text: "–" })));
    rows($("#rows"), [["Type", TYPES[type]], N.res.length ? ["Isolation resistor", sig(N.res[0].r, 4), "Ω"] : null, type === "ratrace" ? ["Ring radius, centre of the line", ...fm.len(P.radius, 4)] : null, ["Excess loss at the centre", exl < 5e-4 ? "0" : sig(exl, 3), "dB"], ["Guided wavelength, port line", ...fm.len(w0.mm, 4)], ["Isolation at the centre", iso[200] <= -60 ? "better than 60" : sig(-iso[200], 3), "dB"]]);
    const fx = { label: "Frequency (GHz)", tip: v => sig(v, 4) + " GHz" }, nm = i => `S${i + 1}1, ${PORT[type][i]}`;
    const main = [{ name: nm(1), x, y: S.map(v => db(v[1])), c: 1 }, { name: nm(2), x, y: S.map(v => db(v[2])), c: 2, dash: "7 4" }, { name: "S11, match", x, y: s11, c: 3 }, { name: type === "wilkinson" ? "S32, isolation" : nm(3), x, y: iso, c: 4 }];
    c1.set({ height: 340, x: fx, y: { label: "Magnitude (dB)", min: -50, max: 2 }, series: main, h: [{ y: q.lim, label: "Limit" }], band: ok(200) ? [{ x0: x[a], x1: x[b] }] : [] });
    const lo = Math.min(db(c[1]), db(c[2])) - 2.5, hi = Math.max(db(c[1]), db(c[2])) + 1.5;
    c2.set({ height: 250, x: { ...fx, min: q.f * 0.8, max: q.f * 1.2 }, y: { label: "Output level (dB)", min: lo, max: Math.min(hi, 0.3) }, series: main.slice(0, 2) });
    let last = dp; const ph = []; for (let i = 200; i <= 400; i++) { let d = (R.arg(S[i][1]) - R.arg(S[i][2])) * 180 / Math.PI; d -= 360 * Math.round((d - last) / 360); last = d; ph[i] = d; } last = dp; for (let i = 199; i >= 0; i--) { let d = (R.arg(S[i][1]) - R.arg(S[i][2])) * 180 / Math.PI; d -= 360 * Math.round((d - last) / 360); last = d; ph[i] = d; }
    c3.set({ height: 250, x: { ...fx, min: q.f * 0.8, max: q.f * 1.2 }, y: { label: "Phase, port 2 to 3 (°)", min: dp - 20, max: dp + 20 }, series: [{ name: "Phase difference", x, y: ph, c: 1 }] });
  }
  function engsplit(v) { const [a, u] = engs(v, "Hz", 3).split(" "); return v > 0 ? [a, u] : ["0", "Hz"]; }
  $("#x-csv").addEventListener("click", () => c1.csv(type + ".csv"));
  $("#x-snp").addEventListener("click", () => {
    const q = fm.st, n = N.ports, f = v => `${v[0].toFixed(8)} ${v[1].toFixed(8)}`, rowsOf = SW.x.map(x => { const S = Array.from({ length: n }, (_, p) => K.sparam(N, q.z0, x / q.f, p)); return Array.from({ length: n }, (_, i) => (i ? "  " : (x * 1e9).toFixed(0) + " ") + S.map(c => f(c[i])).join(" ")).join("\n"); });
    save(`${type}-${q.f}GHz.s${n}p`, [`! ${TYPES[type]}, electronics101.online`, `# HZ S RI R ${q.z0}`, ...rowsOf].join("\n") + "\n");
  });
  toolbar($("#bar"), { forms: () => [fm], units: true, text: () => asText(TYPES[type] + ", electronics101.online", $("#rows"), $("#big")) + "\n" + [...$("#lines").rows].map(r => [...r.cells].map(c => c.textContent).join(" | ")).join("\n") });
  tabs($("#tabs"), Object.entries(TYPES), id => { type = id; const k = $("#pane"); k.setAttribute("aria-labelledby", "tab-" + id); update(); }, "type");
})();
