/* Link budget and radar range */
(function () {
  "use strict";
  const { $, h, form, toolbar, big, rows, msg, asText, sig, eng, tabs } = UI, Y = E101Sys;
  const km = (m, n) => m >= 1000 ? [sig(m / 1000, n || 4), "km"] : [sig(m, n || 4), "m"], kms = (m, n) => km(m, n).join(" ");
  let tab = "link";

  /* ------------------------------------------------ radio link */
  const LK = [
    { id: "f", label: "Frequency", unit: "MHz", val: 2440, min: 0.1, max: 300000, slider: [100, 100000, true] },
    { id: "d", label: "Distance", unit: "km", val: 1, min: 0.001, max: 1e9, slider: [0.01, 1000, true] },
    { id: "pt", label: "Transmitter power", unit: "dBm", val: 20, min: -60, max: 100, slider: [-10, 60] },
    { id: "gt", label: "Transmitter antenna gain", unit: "dBi", val: 2, min: -40, max: 90 },
    { id: "gr", label: "Receiver antenna gain", unit: "dBi", val: 2, min: -40, max: 90 },
    { id: "model", type: "select", label: "Path", val: "free", opts: [["free", "Free space"], ["two", "Two-ray, flat ground"], ["log", "Path loss exponent (city, indoor)"]] },
    { id: "ht", label: "Transmitter antenna height", unit: "m", val: 10, min: 0.1, max: 10000, show: q => q.model === "two" },
    { id: "hr", label: "Receiver antenna height", unit: "m", val: 2, min: 0.1, max: 10000, show: q => q.model === "two" },
    { id: "n", label: "Path loss exponent n", val: 3, min: 1.5, max: 6, chips: [["Open 2", 2], ["Suburb 3", 3], ["City 3.5", 3.5], ["Indoor 4", 4]], help: "The first metre is free space.", show: q => q.model === "log" },
    { id: "rxm", type: "seg", label: "Receiver", val: "sens", opts: [["sens", "Sensitivity"], ["nf", "Noise figure"]] },
    { id: "sens", label: "Receiver sensitivity", unit: "dBm", val: -90, min: -200, max: 30, help: "Use the value from the data sheet for your data rate.", show: q => q.rxm === "sens" },
    { id: "nf", label: "Receiver noise figure", unit: "dB", val: 6, min: 0, max: 40, show: q => q.rxm === "nf" },
    { id: "snr", label: "Signal-to-noise ratio that you need", unit: "dB", val: 10, min: -30, max: 60, show: q => q.rxm === "nf" },
    { id: "bw", label: "Bandwidth", unit: "MHz", val: 20, min: 0.00001, max: 20000 },
    { id: "fade", label: "Fade margin that you want", unit: "dB", val: 10, min: 0, max: 60, help: "Extra power for rain, movement and obstacles." },
    { id: "lt", label: "Transmitter cable loss", unit: "dB", val: 0.5, min: 0, max: 60, more: true },
    { id: "lr", label: "Receiver cable loss", unit: "dB", val: 0.5, min: 0, max: 60, more: true },
    { id: "lm", label: "Other loss (walls, polarisation, pointing)", unit: "dB", val: 0, min: 0, max: 200, more: true },
    { id: "att", label: "Rain and gas loss", unit: "dB/km", val: 0, min: 0, max: 100, more: true }
  ];
  const fl = form($("#f-link"), LK, () => tab === "link" && link());
  const PRE = [
    ["Wi-Fi, 2.4 GHz", { f: 2440, d: 0.05, pt: 20, gt: 2, gr: 0, model: "log", n: 3, rxm: "sens", sens: -82, bw: 20, fade: 10, lt: 0.5, lr: 0, lm: 0, att: 0 }],
    ["LoRa, 868 MHz", { f: 868, d: 5, pt: 14, gt: 2, gr: 2, model: "log", n: 2.7, rxm: "sens", sens: -137, bw: 0.125, fade: 10, lt: 0.5, lr: 0.5, lm: 0, att: 0 }],
    ["5G, 3.5 GHz", { f: 3500, d: 0.4, pt: 46, gt: 24, gr: 0, model: "log", n: 3, rxm: "nf", nf: 7, snr: 10, bw: 100, fade: 10, lt: 0, lr: 0, lm: 15, att: 0 }],
    ["Microwave link, 18 GHz", { f: 18000, d: 10, pt: 20, gt: 42, gr: 42, model: "free", rxm: "nf", nf: 5, snr: 25, bw: 56, fade: 30, lt: 1, lr: 1, lm: 0, att: 0 }],
    ["Satellite TV, 12 GHz", { f: 12000, d: 38000, pt: 50, gt: 33, gr: 36, model: "free", rxm: "nf", nf: 0.7, snr: 7, bw: 33, fade: 2, lt: 1, lr: 0.2, lm: 0.5, att: 0 }]
  ];
  $("#p-link").append(...PRE.map(([t, v]) => h("button", { type: "button", text: t, onclick: () => fl.set(v) })));
  const c1 = Charts.chart($("#c-link")), c2 = Charts.chart($("#c-steps"));

  function link() {
    const q = fl.st, o = { f: q.f * 1e6, d: q.d * 1e3, pt: q.pt, lt: q.lt, gt: q.gt, gr: q.gr, lr: q.lr, lm: q.lm, att: q.att, bw: q.bw * 1e6, model: q.model, ht: q.ht, hr: q.hr, n: q.n, d0: 1, fade: q.fade, nf: q.rxm === "nf" ? q.nf : 6, snr: q.rxm === "nf" ? q.snr : 0, sens: q.rxm === "sens" ? q.sens : null }, r = Y.link(o), lam = Y.C0 / o.f, spare = r.margin - q.fade;
    big($("#b-link"), [["Received power", sig(r.pr, 4), "dBm", q.rxm === "nf" ? `signal-to-noise ${sig(r.snr, 3)} dB` : ""], ["Link margin", sig(r.margin, 3), "dB", `you want ${sig(q.fade, 3)} dB`], ["Largest distance", ...(r.max ? km(r.max, 3) : ["–", ""]), `with ${sig(q.fade, 3)} dB margin`], ["Path loss", sig(r.L, 4), "dB", { free: "free space", two: "two-ray ground", log: `exponent ${sig(q.n, 2)}` }[q.model]]]);
    msg($("#m-link"), spare >= 0 ? "ok" : r.margin >= 0 ? "warn" : "bad", spare >= 0 ? `The link works with ${sig(spare, 3)} dB more than your fade margin.` : r.margin >= 0 ? `The link works in good conditions, but it needs ${sig(-spare, 3)} dB more for your fade margin.` : `The link does not work. It needs ${sig(-r.margin, 3)} dB more, and ${sig(-spare, 3)} dB more with the fade margin.`);
    const top = Math.max(o.d, r.max || 0) * 3, bot = Math.max(1, Math.min(o.d, r.max || o.d) / 100), X = Array.from({ length: 601 }, (_, i) => bot * (top / bot) ** (i / 600)), pr = X.map(d => r.base - Y.pathLoss(o, d)), fr = X.map(d => r.base - Y.fspl(d, o.f));
    c1.set({ height: 330, x: { label: "Distance", log: true, fmt: v => kms(v, 3), tip: v => kms(v, 4) }, y: { label: "Received power (dBm)", tip: v => sig(v, 4) + " dBm", min: Math.min(r.sens, r.pr, pr[600]) - 8 }, series: [{ name: q.model === "free" ? "Received power" : "Received power, your path", x: X, y: pr, c: 1 }, ...(q.model !== "free" || q.att ? [{ name: "Free space", x: X, y: fr, c: 3, dash: "6 4" }] : [])], h: [{ y: r.sens, label: "Sensitivity", below: true }, ...(q.fade ? [{ y: r.sens + q.fade, label: "Sensitivity and fade margin" }] : [])], v: [{ x: o.d, label: "Your distance" }] });
    const st = [["Transmitter", q.pt], ["Cable", -q.lt], ["Antenna", q.gt], ["Path", -r.L], ["Other", -q.lm], ["Antenna", q.gr], ["Cable", -q.lr]]; let v = 0; const Yv = st.map(([, a]) => (v += a)), N = st.length;
    c2.set({ height: 280, x: { label: "Signal path", min: 0, max: N - 1, fmt: x => Number.isInteger(+x.toFixed(6)) ? st[Math.round(x)][0] : "", tip: x => st[Math.round(x)][0] }, y: { label: "Level (dBm)", tip: a => sig(a, 4) + " dBm" }, series: [{ name: "Level", x: st.map((_, i) => i), y: Yv, c: 1 }], h: [{ y: r.sens, label: "Sensitivity" }] });
    $("#steps").replaceChildren(...st.map(([t, a], i) => h("tr", {}, h("td", { text: i === 0 ? "Transmitter power" : i < 3 ? `Transmitter ${t.toLowerCase()}` : i === 3 ? "Path loss" : i === 4 ? "Other loss" : `Receiver ${t.toLowerCase()}` }), h("td", { class: "n", text: i ? (a > 0 ? "+" : "") + sig(a, 3) + " dB" : "" }), h("td", { class: "n", text: sig(Yv[i], 4) + " dBm" }))));
    rows($("#r-link"), [["Radiated power (EIRP)", sig(r.eirp, 4), "dBm"], ["EIRP", ...eng(10 ** (r.eirp / 10) / 1000, "W", 3)], ["Sensitivity", sig(r.sens, 4), "dBm"], q.rxm === "nf" ? ["Noise power in the receiver", sig(r.noise, 4), "dBm"] : null, q.rxm === "nf" ? ["Capacity limit (Shannon)", ...eng(r.cap, "bit/s", 3)] : null, ["Wavelength", ...eng(lam, "m", 4)], ["First Fresnel zone, radius in the middle", ...km(r.fresnel, 3)], q.model === "two" ? ["Break point of the two-ray model", ...km(Y.breakpoint(o), 3)] : null, ["Time of flight", ...eng(o.d / Y.C0, "s", 3)]]);
  }

  /* ------------------------------------------------ radar */
  const RD = [
    { id: "f", label: "Frequency", unit: "GHz", val: 9.4, min: 0.01, max: 300, slider: [0.3, 100, true] },
    { id: "pt", label: "Peak transmitter power", unit: "W", val: 25000, min: 1e-6, max: 1e8, slider: [0.001, 1e6, true] },
    { id: "g", label: "Antenna gain", unit: "dBi", val: 31, min: -10, max: 80 },
    { id: "rcs", label: "Target radar cross-section", unit: "m²", val: 10, min: 1e-6, max: 1e7, slider: [0.001, 10000, true], chips: [["Bird 0.01", 0.01], ["Person 1", 1], ["Car 10", 10], ["Airliner 100", 100], ["Ship 5000", 5000]] },
    { id: "r", label: "Range to examine", unit: "km", val: 10, min: 0.0001, max: 1e6, slider: [0.01, 1000, true] },
    { id: "tau", label: "Pulse length", unit: "µs", val: 0.25, min: 0.0001, max: 100000 },
    { id: "bw", label: "Signal bandwidth", unit: "MHz", val: 4, min: 0.0001, max: 20000, help: "For a simple pulse, use 1 / pulse length. A larger value means pulse compression." },
    { id: "prf", label: "Pulse repetition frequency", unit: "Hz", val: 2000, min: 0.1, max: 1e7 },
    { id: "np", label: "Number of pulses added", val: 16, min: 1, max: 1e6, int: true, help: "The tool adds the pulses coherently, which is the best case." },
    { id: "nf", label: "Receiver noise figure", unit: "dB", val: 5, min: 0, max: 40, more: true },
    { id: "loss", label: "System loss", unit: "dB", val: 6, min: 0, max: 60, more: true },
    { id: "snr", label: "Signal-to-noise ratio for detection", unit: "dB", val: 13, min: -20, max: 40, help: "13 dB is a usual start value for a constant target.", more: true }
  ];
  const fr = form($("#f-radar"), RD, () => tab === "radar" && radar(), { prefix: "r_" });
  $("#p-radar").append(...[
    ["Marine, X-band", { f: 9.4, pt: 25000, g: 31, rcs: 10, r: 10, tau: 0.25, bw: 4, prf: 2000, np: 16, nf: 5, loss: 6, snr: 13 }],
    ["Airport, S-band", { f: 2.8, pt: 25000, g: 34, rcs: 1, r: 80, tau: 80, bw: 1.5, prf: 1000, np: 16, nf: 2, loss: 8, snr: 13 }],
    ["Drone detection, X-band", { f: 9.4, pt: 100, g: 32, rcs: 0.01, r: 2, tau: 1, bw: 10, prf: 10000, np: 128, nf: 4, loss: 6, snr: 13 }]
  ].map(([t, v]) => h("button", { type: "button", text: t, onclick: () => fr.set(v) })));
  const c3 = Charts.chart($("#c-radar"));
  function radar() {
    const q = fr.st, tb = q.tau * q.bw, R = q.r * 1e3, r = Y.radar({ f: q.f * 1e9, pt: q.pt, g: q.g, rcs: q.rcs, bw: q.bw * 1e6, tau: q.tau * 1e-6, prf: q.prf, n: q.np, nf: q.nf, loss: q.loss, snr: q.snr, pc: Math.max(0, 10 * Math.log10(tb)) });
    const s = r.snr(R), note = [];
    if (tb < 0.8) note.push("The bandwidth is too small for this pulse length. Use 1 / pulse length or more.");
    if (r.duty > 1) note.push("The pulse is longer than the repetition interval.");
    else if (R > r.runamb) note.push(`The target is past the unambiguous range of ${kms(r.runamb, 3)}. Its echo comes after the next pulse.`);
    if (R < r.blind) note.push(`A radar with one antenna cannot see a target nearer than ${kms(r.blind, 3)}, because it still transmits.`);
    big($("#b-radar"), [["Largest range", ...km(r.rmax, 3), `for ${sig(q.snr, 3)} dB signal-to-noise`], ["Signal-to-noise at " + kms(R, 3), sig(s, 3), "dB", `echo ${sig(r.pr(R), 4)} dBm`], ["Range resolution", ...km(r.res, 3)], ["Unambiguous range", ...km(r.runamb, 3)]]);
    msg($("#m-radar"), note.length ? "warn" : s >= q.snr ? "ok" : "bad", note.join(" ") || (s >= q.snr ? `The radar detects the target at ${kms(R, 3)}, with ${sig(s - q.snr, 3)} dB to spare.` : `The echo is too weak at ${kms(R, 3)}. It needs ${sig(q.snr - s, 3)} dB more.`));
    const a = Math.min(R, r.rmax) / 30, b = Math.max(R, r.rmax) * 3, X = Array.from({ length: 401 }, (_, i) => a * (b / a) ** (i / 400));
    c3.set({ height: 330, x: { label: "Range", log: true, fmt: v => kms(v, 3), tip: v => kms(v, 4) }, y: { label: "Signal-to-noise ratio (dB)", tip: v => sig(v, 3) + " dB" }, series: [{ name: `Your target, ${sig(q.rcs, 3)} m²`, x: X, y: X.map(r.snr), c: 1 }, { name: `Target 10 times smaller`, x: X, y: X.map(v => r.snr(v) - 10), c: 3, dash: "6 4" }], h: [{ y: q.snr, label: "Detection" }], v: [{ x: R, label: "Range to examine" }], band: r.duty <= 1 ? [{ x0: Math.max(a, r.blind), x1: Math.min(b, r.runamb) }] : [] });
    rows($("#r-radar"), [["Wavelength", ...eng(r.lam, "m", 4)], ["Noise power in the receiver", sig(r.noise, 4), "dBm"], ["Pulse compression gain", sig(Math.max(0, 10 * Math.log10(tb)), 3), "dB"], ["Gain from adding pulses", sig(10 * Math.log10(q.np), 3), "dB"], ["Average power", ...eng(q.pt * Math.min(1, r.duty), "W", 3)], ["Duty cycle", sig(r.duty * 100, 3), "%"], ["Blind range", ...km(r.blind, 3)], ["Unambiguous speed", "±" + sig(r.vunamb, 3), "m/s"], ["Speed resolution", sig(r.dv, 3), "m/s"], ["Time on the target", ...eng(r.dwell, "s", 3)]]);
  }

  const T = tabs($("#tabs"), [["link", "Radio link"], ["radar", "Radar range"]], id => {
    tab = id; document.querySelectorAll("[data-tab]").forEach(e => { e.hidden = e.dataset.tab !== id; }); (id === "link" ? link : radar)();
  }, "tab");
  $("#csv").addEventListener("click", () => c1.csv("link-budget.csv")); $("#csv2").addEventListener("click", () => c3.csv("radar-range.csv"));
  toolbar($("#bar"), { forms: () => [fl, fr], text: () => T.cur === "link" ? asText("Link budget, electronics101.online", $("#b-link"), $("#r-link")) : asText("Radar range, electronics101.online", $("#b-radar"), $("#r-radar")) });
})();
