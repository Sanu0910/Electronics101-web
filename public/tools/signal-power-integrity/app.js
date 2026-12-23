/* Signal and power integrity calculator */
(function () {
  "use strict";
  const { $, h, form, toolbar, big, rows, msg, asText, sig, engs, eng, later, css } = UI, F = E101Field, S = E101SIPI, SIG = 5.8e7;
  const wait = () => new Promise(r => setTimeout(r));
  let tab = "impedance";

  /* ------------------------------------------------ forms */
  const diff = q => q.kind === "diff" || tab === "crosstalk";
  const stack = form($("#f-stack"), [
    { id: "type", type: "seg", label: "Trace type", val: "ms", opts: [["ms", "Microstrip"], ["sl", "Stripline"]] },
    { id: "kind", type: "seg", label: "Signal", val: "se", opts: [["se", "Single-ended"], ["diff", "Differential"]], show: () => tab !== "crosstalk" },
    { id: "w", label: "Trace width W", len: true, val: 0.2, min: 0.02, max: 20, slider: [0.05, 2, true] },
    { id: "gap", label: "Gap S between the traces", len: true, val: 0.2, min: 0.02, max: 20, slider: [0.05, 2, true], show: diff },
    { id: "h", label: "Height above the ground plane", len: true, val: 0.11, min: 0.02, max: 10, slider: [0.05, 1.6, true] },
    { id: "h2", label: "Height below the upper plane", len: true, val: 0.2, min: 0.02, max: 10, slider: [0.05, 1.6, true], show: q => q.type === "sl" },
    { id: "er", label: "Relative permittivity εr", val: 4.2, min: 1, max: 20, more: true },
    { id: "tand", label: "Loss tangent tan δ", val: 0.018, min: 0, max: 0.2, chips: [["FR-4", 0.018], ["Mid loss", 0.008], ["Low loss", 0.003]], more: true },
    { id: "t", label: "Copper thickness", unit: "µm", val: 35, min: 5, max: 210, chips: [["½ oz", 17.5], ["1 oz", 35], ["2 oz", 70]], more: true },
    { id: "rough", label: "Copper roughness (RMS)", unit: "µm", val: 0.5, min: 0, max: 5, more: true }
  ], () => update());
  const goal = form($("#f-goal"), [
    { id: "target", label: "Target impedance", unit: "Ω", val: 50, min: 10, max: 200, chips: [["50 Ω", 50], ["85 Ω diff", 85], ["90 Ω diff", 90], ["100 Ω diff", 100]] },
    { id: "f", label: "Frequency for the loss", unit: "GHz", val: 5, min: 0.001, max: 100 }
  ], () => update());
  const chan = form($("#f-chan"), [
    { id: "len", label: "Trace length", len: true, val: 150, min: 1, max: 3000, slider: [5, 1000, true] },
    { id: "rate", label: "Data rate", unit: "Gb/s", val: 5, min: 0.001, max: 112, slider: [0.1, 56, true] },
    { id: "tr", label: "Rise time (10–90 %)", unit: "ps", val: 60, min: 1, max: 100000, slider: [5, 2000, true] },
    { id: "term", type: "select", label: "Termination", val: "par", opts: [["none", "None (open receiver)"], ["ser", "Series resistor at the driver"], ["par", "Parallel resistor at the receiver"]] },
    { id: "auto", type: "check", label: "Match the resistor to the line", val: true, show: q => q.term !== "none" },
    { id: "rt", label: "Termination resistor", unit: "Ω", val: 50, min: 0, max: 1000, show: q => q.term !== "none" && !q.auto },
    { id: "rs", label: "Driver output resistance", unit: "Ω", val: 25, min: 0.5, max: 500, slider: [5, 100] },
    { id: "cl", label: "Receiver capacitance", unit: "pF", val: 0.5, min: 0, max: 100, more: true },
    { id: "cs", label: "Driver capacitance", unit: "pF", val: 0.5, min: 0, max: 100, more: true },
    { id: "v", label: "Driver swing", unit: "V", val: 1, min: 0.05, max: 20, more: true }
  ], () => update());
  const xt = form($("#f-xt"), [
    { id: "len", label: "Coupled length", len: true, val: 50, min: 0.5, max: 2000, slider: [2, 500, true] },
    { id: "tr", label: "Rise time (10–90 %)", unit: "ps", val: 100, min: 1, max: 100000, slider: [10, 2000, true] },
    { id: "v", label: "Aggressor swing", unit: "V", val: 1, min: 0.05, max: 20 },
    { id: "lim", label: "Crosstalk limit", unit: "%", val: 3, min: 0.1, max: 50 }
  ], () => update(), { prefix: "x" });
  const pdn = form($("#f-pdn"), [
    { id: "v", label: "Supply voltage", unit: "V", val: 1, min: 0.2, max: 60 },
    { id: "rip", label: "Permitted ripple", unit: "± %", val: 3, min: 0.1, max: 20 },
    { id: "di", label: "Load current step", unit: "A", val: 3, min: 0.001, max: 1000, slider: [0.1, 100, true] },
    { id: "fmax", label: "Highest frequency for the board", unit: "MHz", val: 50, min: 0.1, max: 1000, help: "Above about 50 to 100 MHz, the package and the die control the impedance, not the board." },
    { id: "rv", label: "Regulator output resistance", unit: "mΩ", val: 1, min: 0.01, max: 1000, more: true },
    { id: "lv", label: "Regulator output inductance", unit: "nH", val: 10, min: 0.01, max: 10000, more: true },
    { id: "mount", label: "Mounting inductance for each capacitor", unit: "nH", val: 0.5, min: 0, max: 10, help: "Vias, pads and planes. 0.3 to 1 nH is usual.", more: true },
    { id: "area", label: "Power plane area", unit: "cm²", val: 25, min: 0, max: 5000, more: true },
    { id: "gap", label: "Distance between the planes", unit: "µm", val: 100, min: 5, max: 3000, more: true },
    { id: "er", label: "Plane dielectric εr", val: 4.2, min: 1, max: 100, more: true }
  ], () => update(), { prefix: "p" });
  const dc = form($("#f-dc"), [
    { id: "i", label: "Current", unit: "A", val: 2, min: 0.001, max: 500, slider: [0.1, 50, true] },
    { id: "w", label: "Trace width", len: true, val: 1, min: 0.05, max: 200, slider: [0.1, 20, true] },
    { id: "len", label: "Trace length", len: true, val: 50, min: 0.5, max: 5000, slider: [5, 500, true] },
    { id: "t", label: "Copper thickness", unit: "µm", val: 35, min: 5, max: 400, chips: [["½ oz", 17.5], ["1 oz", 35], ["2 oz", 70]] },
    { id: "layer", type: "seg", label: "Layer", val: "ext", opts: [["ext", "Outer"], ["int", "Inner"]] },
    { id: "rise", label: "Permitted temperature rise", unit: "°C", val: 10, min: 1, max: 100 },
    { id: "ta", label: "Ambient temperature", unit: "°C", val: 25, min: -55, max: 150, more: true },
    { id: "v", label: "Supply voltage", unit: "V", val: 3.3, min: 0.2, max: 100, more: true },
    { id: "d", label: "Via hole diameter", len: true, val: 0.3, min: 0.05, max: 5, more: true },
    { id: "pl", label: "Via plating", unit: "µm", val: 25, min: 5, max: 100, more: true },
    { id: "bt", label: "Board thickness", len: true, val: 1.6, min: 0.1, max: 10, more: true }
  ], () => update(), { prefix: "d" });

  /* ------------------------------------------------ stackup */
  const shape = q => { const s = { type: q.type, w: q.w, h: q.h, t: q.t / 1e3, er: q.er, gap: diff(q) ? q.gap : null }; if (q.type === "sl") s.b = q.h + s.t + q.h2; return s; };
  const loss = (q, f) => ({ f, sigma: SIG, tand: q.tand, rough: q.rough });
  const memo = new Map();
  function line(q, mode) { // cached field solution with loss at 1 GHz
    const s = shape(q), k = JSON.stringify([s, mode, q.rough]);
    if (!memo.has(k)) { if (memo.size > 60) memo.clear(); memo.set(k, F.modeLine(s, mode, loss(q, 1))); }
    return memo.get(k);
  }
  const rdc = q => 1 / (SIG * q.w * q.t * 1e-9); // ohm per metre
  const rac = (m, q) => F.skinRs(1, SIG) * m.dZ / F.ETA0 * F.roughK(q.rough, F.skinDepth(5, SIG));

  /* ------------------------------------------------ 1. impedance */
  const xs = XS.crossSection($("#xs"), 300), cw = Charts.chart($("#c-w"));
  let run = 0;
  async function impedance() {
    const q = stack.st, d = q.kind === "diff", me = ++run, o = line(q, d ? "odd" : "even"), z = d ? 2 * o.z0 : o.z0, l = F.lossAt(o, goal.st.f, loss(q));
    const e = d ? line(q, "even") : null, v = F.C0 / Math.sqrt(o.ee), off = (z / goal.st.target - 1) * 100;
    big($("#b-imp"), [[d ? "Differential impedance" : "Impedance Z₀", sig(z, 4), "Ω", `${sig(off, 2)} % from the target`], ["Delay", sig(1e9 / v, 4), "ps/mm", `εeff ${sig(o.ee, 4)}`], ["Loss", sig((l.ac + l.ad) / 10, 3), "dB/100 mm", `at ${sig(goal.st.f, 3)} GHz`]]);
    msg($("#m-imp"), Math.abs(off) <= 10 ? "ok" : "warn", Math.abs(off) <= 10 ? `The impedance is in the usual ±10 % manufacturing tolerance for ${sig(goal.st.target, 4)} Ω.` : `The impedance is outside ±10 % of ${sig(goal.st.target, 4)} Ω. Press “Find the width” to correct it.`);
    rows($("#r-imp"), [d && ["Odd-mode impedance", sig(o.z0, 4), "Ω"], d && ["Even-mode impedance", sig(e.z0, 4), "Ω"], d && ["Common-mode impedance", sig(e.z0 / 2, 4), "Ω"], ["Conductor loss", sig(l.ac / 10, 3), "dB/100 mm"], ["Dielectric loss", sig(l.ad / 10, 3), "dB/100 mm"], ["Capacitance", sig(o.C * 1e10, 4), "pF/cm"], ["Inductance", sig(o.L * 1e7, 4), "nH/cm"], ["DC resistance", sig(rdc(q) / 10, 4), "Ω/100 mm"]]);
    xs.set(shape(q), d ? "odd" : "even", stack.len);
    const ws = Array.from({ length: 11 }, (_, i) => q.w * Math.pow(6, i / 10 - 0.5)), ys = [], mil = stack.units === "mil" ? 0.0254 : 1;
    for (const w of ws) { await wait(); if (me !== run) return; const c = m => F.solve({ ...shape(q), w }, d ? "odd" : "even", { air: m, q: 1 }).C; ys.push((d ? 2 : 1) / (F.C0 * Math.sqrt(c(false) * c(true)))); }
    const k = z / ys[5]; // align the fast sweep with the accurate centre value
    cw.set({ height: 260, x: { label: `Trace width (${stack.units})`, log: true }, y: { label: d ? "Zdiff (Ω)" : "Z₀ (Ω)" }, series: [{ name: "Impedance", x: ws.map(w => w / mil), y: ys.map(y => y * k), c: 1 }], h: [{ y: goal.st.target, label: "Target" }], v: [{ x: q.w / mil, label: "This design" }] });
  }
  $("#solve").addEventListener("click", async e => {
    const b = e.currentTarget, q = stack.st, d = q.kind === "diff"; b.disabled = true; await wait();
    const s = shape(q); if (d) s.gap = q.gap;
    const w = F.synthField(s, goal.st.target, d); b.disabled = false;
    if (!isFinite(w)) return UI.toast("No width gives this impedance. Change the height or the gap.");
    stack.set({ w: +w.toPrecision(4) }); UI.toast("Width set to " + stack.len(w, 4).join(" ") + ".");
  });

  /* ------------------------------------------------ 2. reflections and eye */
  const cs = Charts.chart($("#c-step")), ci = Charts.chart($("#c-il")), ey = $("#eye");
  let lastEye = null;
  function drawEye() {
    if (!lastEye || !ey.clientWidth) return;
    const e = lastEye, W = ey.clientWidth, H = 300, L = 54, B = 40, T = 10, R = 12, dpr = devicePixelRatio || 1, c = ey.getContext("2d");
    ey.width = W * dpr; ey.height = H * dpr; ey.style.height = H + "px"; c.scale(dpr, dpr);
    const p = (e.hi - e.lo) * 0.08, y0 = e.lo - p, y1 = e.hi + p, X = t => L + t / 2 * (W - L - R), Y = v => H - B - (v - y0) / (y1 - y0) * (H - B - T);
    c.font = "11.5px Sora,sans-serif"; c.lineWidth = 1;
    for (const v of Charts.ticks(y0, y1, false, 5)) { c.strokeStyle = css("--grid"); c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(W - R, Y(v)); c.stroke(); c.fillStyle = css("--faint"); c.textAlign = "right"; c.fillText(String(+v.toPrecision(3)).replace("-", "−"), L - 7, Y(v) + 4); }
    c.textAlign = "center"; for (const t of [0, 0.5, 1, 1.5, 2]) { c.fillStyle = css("--faint"); c.fillText(engs(t * e.ui, "s", 3), Math.min(Math.max(X(t), L + 12), W - 32), H - B + 17); }
    c.fillText("Time across two bits", (L + W - R) / 2, H - 5); c.save(); c.translate(12, (H - B + T) / 2); c.rotate(-Math.PI / 2); c.fillText("Voltage (V)", 0, 0); c.restore();
    c.save(); c.beginPath(); c.rect(L, T, W - L - R, H - B - T); c.clip(); c.strokeStyle = css("--s1"); c.globalAlpha = 0.3; c.lineWidth = 1.5; const n = e.far.length;
    for (let b = 0; b < e.bits; b++) { c.beginPath(); for (let i = 0; i <= 2 * e.spb; i++) { const v = e.far[(e.start + b * e.spb + i) % n], x = X(i / e.spb); if (i) c.lineTo(x, Y(v)); else c.moveTo(x, Y(v)); } c.stroke(); }
    c.globalAlpha = 1; if (e.height > 0) { c.strokeStyle = css("--s2"); c.lineWidth = 2; c.beginPath(); c.moveTo(X(1), Y(e.vth - e.height / 2)); c.lineTo(X(1), Y(e.vth + e.height / 2)); c.moveTo(X(1 - e.width / 2), Y(e.vth)); c.lineTo(X(1 + e.width / 2), Y(e.vth)); c.stroke(); }
    c.restore();
  }
  UI.redraw.add(drawEye); new ResizeObserver(drawEye).observe(ey.parentElement);
  function channel() {
    const q = stack.st, k = chan.st, d = q.kind === "diff", o = line(q, d ? "odd" : "even"), z = o.z0;
    const rt = k.auto ? (k.term === "ser" ? Math.max(0, z - k.rs) : z) : k.rt;
    const ln = { L: o.L, C: o.C, rdc: rdc(q), rac: rac(o, q), tan: o.q * q.tand };
    const net = { len: k.len / 1e3, rs: k.rs + (k.term === "ser" ? rt : 0), cs: k.term === "ser" ? 0 : k.cs * 1e-12, rl: k.term === "par" ? Math.max(rt, 1e-3) : Infinity, cl: k.cl * 1e-12 };
    const st = S.step(ln, net, k.v, k.tr * 1e-12), e = lastEye = S.eye(ln, net, k.v, k.tr * 1e-12, k.rate * 1e9), nyq = k.rate / 2 * 1e9;
    // the line alone, matched at both ends
    const il = f => 20 * Math.log10(2 * S.cx.abs(S.transfer(f, ln, { len: net.len, rs: z, cs: 0, rl: z, cl: 0 })[1]));
    const eh = e.height / e.swing * 100, crit = k.tr * 1e-12 / (2 * st.td / net.len) * 1e3;
    big($("#b-chan"), [["Eye height", engs(e.height, "V", 3).split(" ")[0], eng(e.height, "V", 3)[1], `${sig(eh, 3)} % of the ${sig(e.swing, 3)} V swing`], ["Eye width", sig(e.width * 100, 3), "% UI", engs(e.width * e.ui, "s", 3)], ["Overshoot", sig(st.over * 100, 3), "%", "at the receiver"], ["Line loss", sig(-il(nyq), 3), "dB", `at ${sig(nyq / 1e9, 3)} GHz (Nyquist)`]]);
    const bad = eh < 25 || e.width < 0.35, mid = eh < 50 || st.over > 0.2;
    msg($("#m-chan"), bad ? "bad" : mid ? "warn" : "ok", bad ? (st.over > 0.2 ? "Reflections close the eye. Add a termination that matches the line impedance." : "The eye is almost closed. Make the trace shorter, use a low-loss material or decrease the data rate. A receiver equaliser can also help, but this tool does not model one.") : mid ? (st.over > 0.2 ? "The overshoot is more than 20 %. Match the termination to the line impedance." : "The eye is open, but the margin is small.") : "The eye is open and the overshoot is small.");
    rows($("#r-chan"), [["Line impedance" + (d ? " (odd mode)" : ""), sig(z, 4), "Ω"], ["Termination used", k.term === "none" ? "none" : sig(rt, 4), k.term === "none" ? "" : "Ω"], ["Line delay", ...eng(st.td, "s", 4)], ["Settling time to 5 %", ...eng(st.settle, "s", 3)], ["Undershoot", sig(st.under * 100, 3), "%"], ["Longest line without termination", ...stack.len(crit, 3)]]);
    const u = eng(st.t[st.t.length - 1], "s"), sc = { ps: 1e12, ns: 1e9, "µs": 1e6 }[u[1]] || 1e9, t = st.t.map(x => x * sc);
    cs.set({ height: 290, x: { label: `Time (${sc === 1e12 ? "ps" : sc === 1e9 ? "ns" : "µs"})` }, y: { label: "Voltage (V)" }, series: [{ name: "Receiver", x: t, y: st.far, c: 1 }, { name: "Driver pin", x: t, y: st.near, c: 2 }], h: [{ y: st.vf, label: "Settled level" }] });
    const fs = S.logspace(1e7, Math.max(4 * nyq, 1e9), 200);
    ci.set({ height: 260, x: { label: "Frequency (GHz)", log: true }, y: { label: "Line transmission (dB)" }, series: [{ name: "S21", x: fs.map(f => f / 1e9), y: fs.map(il), c: 1 }], v: [{ x: nyq / 1e9, label: "Nyquist" }] });
    drawEye();
  }

  /* ------------------------------------------------ 3. crosstalk */
  const cx = Charts.chart($("#c-xt")), xs2 = XS.crossSection($("#xs2"), 260);
  function coupling(q, k, fast) {
    let e, o;
    if (fast) { const g = (m, a) => F.solve(shape(q), m, { q: 1, air: a }).C, mk = m => { const C = g(m, false); return { C, L: 1 / (F.C0 * F.C0 * g(m, true)) }; }; e = mk("even"); o = mk("odd"); }
    else { e = line(q, "even"); o = line(q, "odd"); }
    const kL = (e.L - o.L) / (e.L + o.L), kC = (o.C - e.C) / (o.C + e.C), td = Math.sqrt((e.L + o.L) * (e.C + o.C)) / 2 * k.len / 1e3, tr = k.tr * 1e-12;
    const kb = (kL + kC) / 4;
    return { kL, kC, td, kb, next: kb * Math.min(1, 2 * td / tr), fext: Math.max(-0.5, Math.min(0.5, -(kL - kC) / 2 * td / tr)) };
  }
  async function crosstalk() {
    const q = stack.st, k = xt.st, me = ++run, c = coupling(q, k), worst = Math.max(c.next, Math.abs(c.fext)) * 100;
    big($("#b-xt"), [["Near-end crosstalk", sig(c.next * 100, 3), "%", engs(c.next * k.v, "V", 3)], ["Far-end crosstalk", sig(c.fext * 100, 3), "%", engs(c.fext * k.v, "V", 3)], ["Gap / height", sig(q.gap / q.h, 3), "", "3 or more is a common rule"]]);
    msg($("#m-xt"), worst <= k.lim ? "ok" : "bad", worst <= k.lim ? `The crosstalk is below the ${sig(k.lim, 3)} % limit.` : `The crosstalk is above the ${sig(k.lim, 3)} % limit. Increase the gap, decrease the height above the plane or use stripline.`);
    rows($("#r-xt"), [["Inductive coupling Lm/L", sig(c.kL * 100, 3), "%"], ["Capacitive coupling Cm/C", sig(c.kC * 100, 3), "%"], ["Saturated near-end value", sig(c.kb * 100, 3), "%"], ["Delay of the coupled length", ...eng(c.td, "s", 3)], ["Near end saturates above", ...stack.len(k.tr * 1e-12 / 2 / c.td * k.len, 3)]]);
    xs2.set(shape(q), "even", stack.len);
    const gs = [0.5, 0.7, 0.9, 1.2, 1.6, 2.1, 2.7, 3.5, 4.5, 6, 8].map(r => r * q.h), a = [], b = [], mil = stack.units === "mil" ? 0.0254 : 1;
    for (const g of gs) { await wait(); if (me !== run) return; const r = coupling({ ...q, gap: g }, k, true); a.push(r.next * 100); b.push(Math.abs(r.fext) * 100); }
    cx.set({ height: 280, x: { label: `Gap between the traces (${stack.units})` }, y: { label: "Crosstalk (%)", min: 0 }, series: [{ name: "Near end", x: gs.map(g => g / mil), y: a, c: 1 }, { name: "Far end (magnitude)", x: gs.map(g => g / mil), y: b, c: 2 }], h: [{ y: k.lim, label: "Limit", bad: true }], v: [{ x: q.gap / mil, label: "This design" }] });
  }

  /* ------------------------------------------------ 4. power network */
  // typical ceramic and polymer parts: C (µF), ESR (mohm), ESL (nH, part only)
  const LIB = [[330, 6, 1.5, "Polymer"], [100, 3, 0.6, "1210"], [22, 3, 0.45, "0805"], [10, 4, 0.4, "0603"], [1, 8, 0.3, "0402"], [0.1, 20, 0.3, "0402"], [0.01, 60, 0.3, "0402"]];
  const START = [{ c: 330, esr: 6, esl: 1.5, n: 1 }, { c: 22, esr: 3, esl: 0.45, n: 2 }, { c: 1, esr: 8, esl: 0.3, n: 4 }];
  const cap0 = new URLSearchParams(location.search).get("caps");
  let caps = START.map(c => ({ ...c }));
  if (cap0) { const v = cap0.split("_").slice(0, 20).map(x => x.split("-").map(Number)).filter(x => x.length === 4 && x.every(y => isFinite(y) && y >= 0) && x[0] > 0); if (v.length) caps = v.map(([c, esr, esl, n]) => ({ c, esr, esl, n: Math.round(n) })); }
  const cp = Charts.chart($("#c-pdn"));
  const netOf = (k, list) => ({ rv: k.rv / 1e3, lv: k.lv * 1e-9, caps: list.map(c => ({ c: c.c * 1e-6, esr: c.esr / 1e3, esl: (c.esl + k.mount) * 1e-9, n: c.n })), cp: k.area > 0 ? F.EPS0 * k.er * k.area * 1e-4 / (k.gap * 1e-6) : 0 });
  function capTable() {
    const cell = (c, k, l) => { const i = h("input", { type: "number", step: "any", min: 0, "aria-label": l, oninput: () => { const v = parseFloat(i.value); if (isFinite(v) && v >= 0) { c[k] = k === "n" ? Math.round(v) : v; power(); } } }); i.value = c[k]; return h("td", {}, i); };
    $("#caps").replaceChildren(...caps.map((c, i) => h("tr", {}, cell(c, "n", "Quantity"), cell(c, "c", "Capacitance in µF"), cell(c, "esr", "ESR in milliohm"), cell(c, "esl", "ESL in nH"), h("td", {}, h("button", { class: "btn sm", type: "button", text: "Remove", onclick: () => { caps.splice(i, 1); capTable(); power(); } })))));
  }
  function power() {
    const k = pdn.st, zt = k.v * k.rip / 100 / k.di, n = netOf(k, caps), fm = k.fmax * 1e6, f0 = 1e3, w = S.worst(n, zt, f0, fm), ok = w.r <= 1;
    big($("#b-pdn"), [["Target impedance", ...eng(zt, "Ω", 3), `${sig(k.v * k.rip * 10, 3)} mV for ${sig(k.di, 3)} A`], ["Highest impedance", ...eng(w.z || 0, "Ω", 3), "at " + engs(w.f || 0, "Hz", 3)], ["Capacitors", String(caps.reduce((a, c) => a + c.n, 0)), "", `${caps.length} values`]]);
    msg($("#m-pdn"), ok ? "ok" : "bad", ok ? `The impedance is below the target up to ${sig(k.fmax, 3)} MHz.` : `The impedance is ${sig(w.r, 3)} times the target at ${engs(w.f, "Hz", 3)}. Press “Suggest capacitors” or change the table.`);
    const fs = S.logspace(1e3, 1e9, 420), bare = netOf(k, []);
    cp.set({ height: 340, x: { label: "Frequency", log: true, fmt: v => engs(v, "Hz", 3) }, y: { label: "Impedance (Ω)", log: true, fmt: v => engs(v, "Ω", 2), tip: v => engs(v, "Ω", 3), min: Math.min(zt / 30, 3e-4), max: Math.max(zt * 100, 1) }, series: [{ name: "Power network", x: fs, y: fs.map(f => S.pdnZ(f, n)), c: 1 }, { name: "Regulator and planes only", x: fs, y: fs.map(f => S.pdnZ(f, bare)), c: 2, dash: "6 4" }], h: [{ y: zt, label: "Target", bad: true }], band: [{ x0: 1e3, x1: fm }] });
    const p = new URLSearchParams(location.search), v = caps.map(c => [c.c, c.esr, c.esl, c.n].join("-")).join("_"), d = START.map(c => [c.c, c.esr, c.esl, c.n].join("-")).join("_");
    if (v === d) p.delete("caps"); else p.set("caps", v);
    const x = p.toString(); try { history.replaceState(null, "", x ? "?" + x : location.pathname); } catch { /* file: pages */ }
  }
  $("#add").addEventListener("click", () => { caps.push({ c: 0.1, esr: 20, esl: 0.3, n: 1 }); capTable(); power(); });
  $("#suggest").addEventListener("click", async e => {
    const b = e.currentTarget, k = pdn.st; b.disabled = true; await wait();
    const zt = k.v * k.rip / 100 / k.di, r = S.pdnFix(netOf(k, []), zt, 1e3, k.fmax * 1e6, LIB.map(l => ({ c: l[0] * 1e-6, esr: l[1] / 1e3, esl: (l[2] + k.mount) * 1e-9 })), 400);
    caps = r.p.caps.map(c => ({ c: +(c.c * 1e6).toPrecision(4), esr: +(c.esr * 1e3).toPrecision(4), esl: +Math.max(0, c.esl * 1e9 - k.mount).toPrecision(3), n: c.n })).sort((a, c) => c.c - a.c);
    b.disabled = false; capTable(); power();
    UI.toast(r.ok ? `${r.added} capacitors meet the target.` : "Capacitors alone cannot meet this target. Decrease the mounting inductance or the highest frequency.");
  });

  /* ------------------------------------------------ 5. DC drop */
  const cd = Charts.chart($("#c-dc"));
  function drop() {
    const k = dc.st, inner = k.layer === "int", t = k.t / 1e3, r = S.trace(k.w, t, k.len, k.i, k.ta, inner), need = i => S.ipcArea(i, k.rise, inner) * 6.4516e-4 / t, wn = need(k.i), ok = k.w >= wn;
    const v = S.via(k.d, k.pl / 1e3, k.bt, k.ta + k.rise), iv = (inner ? 0.024 : 0.048) * Math.pow(k.rise, 0.44) * Math.pow(v.area / 6.4516e-4, 0.725);
    big($("#b-dc"), [["Voltage drop", ...eng(r.V, "V", 3), `${sig(r.V / k.v * 100, 3)} % of ${sig(k.v, 3)} V`], ["Temperature rise", sig(r.dT, 3), "°C", "IPC-2221 estimate"], ["Minimum width", ...dc.len(wn, 3), `for a ${sig(k.rise, 3)} °C rise`], ["Power loss", ...eng(r.P, "W", 3), "in the trace"]]);
    msg($("#m-dc"), ok ? "ok" : "bad", ok ? "The trace is wide enough for this current." : `The trace is too narrow. Use ${dc.len(wn, 3).join(" ")} or more.`);
    rows($("#r-dc"), [["Trace resistance", ...eng(r.R, "Ω", 4)], ["Current density", sig(r.J, 3), "A/mm²"], ["Length in squares", sig(r.squares, 4)], ["Resistance of one via", ...eng(v.R, "Ω", 3)], ["Inductance of one via", ...eng(v.L, "H", 3)], ["Current for one via (estimate)", ...eng(iv, "A", 3)], ["Vias for this current", String(Math.ceil(k.i / iv))]]);
    const is = S.logspace(Math.max(0.05, k.i / 10), k.i * 5, 80), mil = dc.units === "mil" ? 0.0254 : 1;
    cd.set({ height: 280, x: { label: "Current (A)", log: true }, y: { label: `Minimum width (${dc.units})`, log: true }, series: [{ name: "Minimum width", x: is, y: is.map(i => need(i) / mil), c: 1 }], v: [{ x: k.i, label: "This design" }], h: [{ y: k.w / mil, label: "Trace width used" }] });
  }

  /* ------------------------------------------------ start */
  const PANES = { impedance: ["f-stack", "f-goal"], channel: ["f-stack", "f-chan"], crosstalk: ["f-stack", "f-xt"], pdn: ["f-pdn"], drop: ["f-dc"] };
  const RUN = { impedance, channel, crosstalk, pdn: power, drop };
  const go = later(() => RUN[tab](), 30);
  function update() { run++; go(); }
  UI.tabs($("#tabs"), [["impedance", "Trace impedance"], ["channel", "Reflections and eye"], ["crosstalk", "Crosstalk"], ["pdn", "Power network (PDN)"], ["drop", "DC drop and current"]], id => {
    tab = id; for (const p of document.querySelectorAll("[data-form]")) p.hidden = !PANES[id].includes(p.dataset.form);
    stack.refresh(); update();
  }, "tab");
  const all = [stack, goal, chan, xt, pdn, dc];
  toolbar($("#bar"), { forms: () => all, units: true, text: () => { const p = $("#pane-" + tab); return asText("Signal and power integrity, electronics101.online", ...p.querySelectorAll(".big,.rows")); }, reset: () => { caps = START.map(c => ({ ...c })); capTable(); all.forEach(f => f.reset()); } });
  capTable();
})();
