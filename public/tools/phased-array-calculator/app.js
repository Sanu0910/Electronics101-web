/* Phased array designer */
(function () {
  "use strict";
  const { $, h, form, toolbar, big, rows, msg, asText, sig, eng, save } = UI, A = E101Arr, RAD = Math.PI / 180, C0 = 299792458;
  const planar = q => q.kind === "planar";
  const fields = [
    { id: "kind", type: "seg", label: "Array", val: "linear", opts: [["linear", "Linear"], ["planar", "Planar"]] },
    { id: "nx", label: "Elements along x", val: 8, min: 1, max: 64, int: true, slider: [2, 32] },
    { id: "ny", label: "Elements along y", val: 8, min: 1, max: 64, int: true, slider: [2, 32], show: planar },
    { id: "dx", label: "Element spacing", unit: "wavelengths", val: 0.5, min: 0.1, max: 3, slider: [0.3, 1.5], chips: [["0.5 λ", 0.5], ["0.7 λ", 0.7], ["1 λ", 1]] },
    { id: "th", label: "Beam angle from broadside", unit: "°", val: 20, min: -80, max: 80, slider: [-60, 60] },
    { id: "ph", label: "Beam plane φ", unit: "°", val: 0, min: 0, max: 180, slider: [0, 180], show: planar },
    { id: "taper", type: "select", label: "Amplitude taper", val: "uniform", opts: [["uniform", "Uniform: narrowest beam"], ["taylor", "Taylor: low sidelobes"], ["cheb", "Chebyshev: equal sidelobes"], ["cosine", "Cosine on a pedestal"]] },
    { id: "sll", label: "Sidelobe level that you want", unit: "dB down", val: 25, min: 14, max: 60, slider: [15, 50], show: q => q.taper === "taylor" || q.taper === "cheb" },
    { id: "elem", type: "select", label: "Element pattern", val: "patch", opts: [["iso", "Equal in all directions"], ["cos", "cos θ (ideal array element)"], ["patch", "Patch, cos^1.5 θ"]] },
    { id: "f", label: "Frequency", unit: "GHz", val: 28, min: 0.001, max: 1000, chips: [["3.5", 3.5], ["10", 10], ["28", 28], ["77", 77]] },
    { id: "bits", type: "select", label: "Phase shifters", val: 0, opts: [[0, "Ideal"], [2, "2 bits, 90° steps"], [3, "3 bits, 45° steps"], [4, "4 bits, 22.5° steps"], [5, "5 bits, 11.25° steps"], [6, "6 bits, 5.6° steps"]], more: true },
    { id: "off", label: "Frequency offset", unit: "%", val: 0, min: -30, max: 30, slider: [-20, 20], help: "The phase stays the same and the frequency changes. The beam then moves (beam squint).", more: true }
  ];
  const fm = form($("#inputs"), fields, () => { if (!run) update(); }), c1 = Charts.chart($("#c-cut")), po = Charts.polar($("#polar")), p3 = Charts.pattern3d($("#p3d"), [90, 120]);
  let run = 0, U = null;

  function update(fast) {
    const q = fm.st, ny = planar(q) ? q.ny : 1, ph = planar(q) ? q.ph : 0, p = { nx: q.nx, ny, dx: q.dx, dy: q.dx, th: q.th, ph, taper: q.taper, sll: q.sll, bits: q.bits, elem: q.elem, r: 1 + q.off / 100 };
    const a = A.array(p), n = Math.max(q.nx, ny) * q.dx, cut = A.cut(a, ph, n > 12 ? 0.05 : 0.1), near = Math.asin(Math.max(-1, Math.min(1, Math.sin(q.th * RAD) / p.r))) / RAD, m = A.measure(cut, near);
    U = { q, a, ny };
    const sm = A.maxScan(q.dx), gl = [...new Set(ny > 1 && ph % 90 ? [...A.grating(q.dx, a.u0), ...A.grating(q.dx, a.v0)].length ? ["other plane"] : [] : A.grating(q.dx, Math.sin(q.th * RAD)))], real = gl.filter(g => g === "other plane" || Math.abs(g) < 89.9), lam = C0 / (q.f * 1e9);
    const eff = w => w.reduce((s, x) => s + x, 0) ** 2 / (w.length * w.reduce((s, x) => s + x * x, 0)), te = eff(a.wx) * eff(a.wy);
    big($("#big"), [["Directivity", sig(m.peak, 3), "dBi", "without element and feed loss"], ["Beamwidth", isFinite(m.bw) ? sig(m.bw, 3) : "–", isFinite(m.bw) ? "°" : "", isFinite(m.bw) ? "between the −3 dB points" : "wider than the cut"], ["Highest sidelobe", isFinite(m.sll) ? sig(m.sll, 3) : "None", isFinite(m.sll) ? "dB" : "", isFinite(m.sll) ? `at ${sig(m.sllAt, 3)}°` : ""], ["Phase step along x", sig(((-360 * q.dx * a.u0 % 360) + 540) % 360 - 180, 4), "°", "from element to element"]]);
    const lost = q.taper === "taylor" || q.taper === "cheb" ? isFinite(m.sll) && m.sll > -q.sll + 3 : false;
    msg($("#status"), real.length || Math.abs(m.at - near) > 3 || lost ? "warn" : "ok", real.length ? `Grating lobe: a second main beam ${real[0] === "other plane" ? "is in the visible space" : `is at ${real.map(g => sig(g, 3) + "°").join(" and ")}`}. Decrease the spacing to ${sig(1 / (1 + Math.abs(Math.sin(q.th * RAD))), 3)} λ or less.` : Math.abs(m.at - near) > 3 ? `The strongest direction is ${sig(m.at, 3)}°, not ${sig(q.th, 3)}°. The element pattern pulls a wide beam to broadside.` : lost ? `The sidelobe is higher than your ${sig(q.sll, 3)} dB target. ${q.bits ? "The phase steps are a possible cause. " : ""}The scan and the element pattern also change the sidelobes.` : `No grating lobe. With this spacing, you can scan to ${sm >= 89 ? "the horizon" : `±${sig(sm, 3)}°`} without one.`);
    const top = Math.ceil((m.peak + 2) / 5) * 5;
    c1.set({ height: 340, x: { label: "Angle from broadside (degrees)", min: -90, max: 90, tip: v => sig(v, 3) + "°" }, y: { label: "Gain (dBi)", min: top - 50, max: top, tip: v => sig(v, 3) + " dBi" }, series: [{ name: "Array", x: cut.x, y: cut.y, c: 1 }], h: q.taper === "taylor" || q.taper === "cheb" ? [{ y: m.peak - q.sll, label: "Sidelobe target" }] : [], v: [{ x: near, label: q.off ? "Beam at this frequency" : "Beam" }] });
    po.set({ floor: 30, series: [{ name: "Array", fn: d => { const x = d > 180 ? d - 360 : d; return q.elem !== "iso" && Math.abs(x) > 90 ? 0 : a.gain(Math.abs(x) * RAD, (x < 0 ? 180 + ph : ph) * RAD); } }] });
    if (!fast || q.nx * ny <= 256) p3.set((t, f) => a.gain(t, f), 25);
    if (fast) return;
    /* element map */
    const box = $("#map"); box.style.gridTemplateColumns = `repeat(${q.nx},minmax(${q.nx > 16 ? 14 : 30}px,1fr))`;
    box.replaceChildren(...Array.from({ length: ny }, (_, j) => a.wx.map((w, i) => { const v = w * a.wy[j], ang = (((a.px[i] + a.py[j]) % 360) + 360) % 360; return h("div", { title: `Element ${i + 1}${ny > 1 ? ", row " + (j + 1) : ""}: amplitude ${v.toFixed(3)} (${(20 * Math.log10(Math.max(v, 1e-6))).toFixed(1)} dB), phase ${ang.toFixed(1)}°`, style: `--a:${Math.abs(v).toFixed(3)};--p:${ang.toFixed(1)}deg` }, h("i")); })).flat());
    $("#tbl").replaceChildren(...a.wx.map((w, i) => h("tr", {}, h("td", { text: String(i + 1) }), h("td", { class: "n", text: w.toFixed(4) }), h("td", { class: "n", text: (20 * Math.log10(Math.max(Math.abs(w), 1e-6))).toFixed(2) }), h("td", { class: "n", text: ((((a.px[i] % 360) + 360) % 360)).toFixed(1) + "°" }), h("td", { class: "n", text: eng(i * q.dx * a.u0 * lam / C0, "s", 3).join(" ") }))));
    rows($("#rows"), [["Elements", String(q.nx * ny)], ["Element spacing", ...eng(q.dx * lam, "m", 4)], ["Array size", ny > 1 ? `${eng(q.nx * q.dx * lam, "m", 3).join(" ")} × ${eng(ny * q.dx * lam, "m", 3).join(" ")}` : eng(q.nx * q.dx * lam, "m", 3).join(" ")], ["Taper efficiency", sig(te * 100, 3), "%"], ["Loss of the taper", te > 0.9999 ? "0" : sig(-10 * Math.log10(te), 2), "dB"], ["Largest scan with no grating lobe", sm >= 89 ? "±90" : sm < 0.01 ? "0" : "±" + sig(sm, 3), "°"], ["Beam squint for +1 % frequency", Math.abs(q.th) < 1e-9 ? "0" : sig(-Math.tan(q.th * RAD) * 0.01 / RAD, 2), "°"], ["Far field starts at", ...eng(2 * (Math.hypot(q.nx, ny > 1 ? ny : 0) * q.dx * lam) ** 2 / lam, "m", 3)]]);
  }
  /* beam sweep */
  const play = $("#play");
  function stop() { cancelAnimationFrame(run); run = 0; play.textContent = "Sweep the beam"; play.setAttribute("aria-pressed", "false"); }
  play.addEventListener("click", () => {
    if (run) { stop(); fm.set({}); return; }
    play.textContent = "Stop"; play.setAttribute("aria-pressed", "true"); const keep = fm.st.th, t0 = performance.now(); let last = 0;
    const step = t => { if (!run) return; const x = (t - t0) / 6000; if (x >= 1) { stop(); fm.set({ th: keep }); return; } if (t - last > 45) { last = t; fm.st.th = +(50 * Math.sin(2 * Math.PI * x)).toFixed(1); fm.refresh(); update(true); } run = requestAnimationFrame(step); };
    run = requestAnimationFrame(step);
  });
  $("#csv").addEventListener("click", () => c1.csv("array-pattern.csv"));
  $("#x-w").addEventListener("click", () => save("array-weights.csv", ["x,y,amplitude,phase_deg", ...Array.from({ length: U.ny }, (_, j) => U.a.wx.map((w, i) => `${i + 1},${j + 1},${(w * U.a.wy[j]).toFixed(5)},${((((U.a.px[i] + U.a.py[j]) % 360) + 360) % 360).toFixed(2)}`)).flat()].join("\n"), "text/csv"));
  toolbar($("#bar"), { forms: () => [fm], text: () => asText("Phased array, electronics101.online", $("#rows"), $("#big")) });
  update();
})();
