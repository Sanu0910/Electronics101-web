/* Antenna design calculator */
(function () {
  "use strict";
  const { $, h, s, form, toolbar, big, rows, msg, asText, sig, eng, engs } = UI, A = E101Ant, C0 = A.C0, PI = Math.PI, db = A.db;
  const F = (val, unit, sl) => ({ id: "f", label: "Frequency", unit, val, min: 0.001, max: 300000, slider: sl });
  const dia = v => ({ id: "d", label: "Conductor diameter", len: true, val: v, min: 0.01, max: 200, more: true });
  let cur = null, fm = null, timer = 0;
  const len = (m, n) => fm.len(m * 1e3, n || 4);

  /* ---------------------------------------- drawings: simple line figures with dimensions */
  function canvas(w, hh, label) {
    const g = s("svg", { viewBox: `0 0 ${w} ${hh}`, role: "img", "aria-label": label }); g.style.cssText = "max-width:460px;margin:0 auto";
    const o = { g, line: (d, c, sw, x) => g.append(s("path", { d, fill: "none", stroke: c || "var(--fg)", "stroke-width": sw || 1.3, "stroke-linecap": "round", "stroke-linejoin": "round", ...x })), rect: (x, y, a, b, f, st) => g.append(s("rect", { x, y, width: a, height: b, fill: f, stroke: st || "var(--fg)", "stroke-width": 1 })), text: (x, y, t, a, c) => { const e = s("text", { x, y, "text-anchor": a || "middle", "font-size": 13, "font-weight": 600, fill: c || "var(--fg)" }); e.textContent = t; g.append(e); }, dot: (x, y) => g.append(s("circle", { cx: x, cy: y, r: 5, fill: "var(--s1)", stroke: "var(--panel)", "stroke-width": 2 })) };
    o.dh = (a, b, y, t, up) => { o.line(`M${a} ${y - 5}v10M${b} ${y - 5}v10M${a} ${y}H${b}`, "var(--faint)"); o.text((a + b) / 2, up === false ? y + 18 : y - 8, t); };
    o.dv = (x, a, b, t, left) => { o.line(`M${x - 5} ${a}h10M${x - 5} ${b}h10M${x} ${a}V${b}`, "var(--faint)"); o.text(left ? x - 9 : x + 9, (a + b) / 2 + 5, t, left ? "end" : "start"); };
    return o;
  }
  const L = m => len(m, 3).join(" ");

  /* sweep of S11 for wire antennas: zf(f) -> [R, X] */
  function s11(zf, f, span, z0, n) {
    const x = [], y = []; for (let i = 0; i < n; i++) { const q = f * (1 - span / 2 + span * i / (n - 1)), z = zf(q), a = Math.hypot(z[0] - z0, z[1]) / Math.hypot(z[0] + z0, z[1]); x.push(q); y.push(Math.max(-50, 20 * Math.log10(Math.max(a, 1e-5)))); }
    let a = 0, b = 0, w = null; const lim = 20 * Math.log10(1 / 3), m = y.indexOf(Math.min(...y));
    if (y[m] <= lim) { a = b = m; while (a > 0 && y[a - 1] <= lim) a--; while (b < n - 1 && y[b + 1] <= lim) b++; const cut = (i, j) => y[j] === undefined ? x[i] : x[i] + (x[j] - x[i]) * (lim - y[i]) / (y[j] - y[i]); w = [cut(a, a - 1), cut(b, b + 1)]; } return { x, y, w };
  }
  const zt = (r, x) => Math.abs(x) < 0.005 * r ? sig(r, 3) : `${sig(r, 3)} ${x < 0 ? "−" : "+"} j${sig(Math.abs(x), 3)}`;
  const vswr = (R, X, z0) => { const g = Math.hypot(R - z0, X) / Math.hypot(R + z0, X); return (1 + g) / (1 - g); };

  /* ---------------------------------------- antenna types
     calc(q) returns {big, rows, status, gain(theta, phi), cuts: [[name, fn(deg)]], sweep, draw} */
  const TYPES = {
    patch: {
      name: "Microstrip patch", fields: [
        F(2.4, "GHz", [0.3, 60, true]),
        { id: "mat", type: "select", label: "Board material", val: "fr4", opts: [...XS.MATERIALS.map(m => [m.id, `${m.name} (εr ${m.er})`]), ["custom", "Custom material"]] },
        { id: "h", label: "Board thickness h", len: true, val: 1.6, min: 0.02, max: 30, slider: [0.1, 6, true] },
        { id: "er", label: "Relative permittivity εr", val: 4.4, min: 1.0001, max: 40, more: true }, { id: "tand", label: "Loss tangent tan δ", val: 0.02, min: 0, max: 0.3, more: true },
        { id: "z0", label: "Feed impedance", unit: "Ω", val: 50, min: 10, max: 300, more: true }],
      link: (q, id) => { if (id === "mat" && q.mat !== "custom") { const m = XS.MATERIALS.find(x => x.id === q.mat); q.er = m.er; q.tand = m.tand; q.h = m.h; } if (id === "er" || id === "tand") q.mat = "custom"; },
      calc(q) {
        const f = q.f * 1e9, p = A.patch({ f, er: q.er, h: q.h / 1e3, tand: q.tand, z0: q.z0 }), thick = q.h / 1e3 * Math.sqrt(q.er) / p.l0;
        return {
          big: [["Patch width W", ...len(p.W)], ["Patch length L", ...len(p.L)], ["Gain", sig(db(p.G), 3), "dBi", `efficiency ${sig(p.eff * 100, 3)} %`], ["Bandwidth", ...eng(p.bw * f, "Hz", 3), `${sig(p.bw * 100, 3)} %, VSWR 2`]],
          rows: [["Inset feed depth", ...(isFinite(p.inset) ? len(p.inset) : ["–", ""])], ["Edge resistance", sig(p.Redge, 4), "Ω"], ["Effective permittivity", sig(p.ee, 4)], ["Length extension ΔL", ...len(p.dL)], ["Directivity", sig(db(p.D), 3), "dBi"], ["Total Q", sig(p.Q, 3)], ["Free-space wavelength", ...len(p.l0)], ["Suggested ground plane", `${len(p.W + 6 * q.h / 1e3).join(" ")} × ${len(p.L + 6 * q.h / 1e3).join(" ")}`]],
          status: thick > 0.07 ? ["warn", "The board is thick for this frequency. The model does not include surface waves, so the real gain is lower."] : p.eff < 0.5 ? ["warn", "More than half of the power is lost in the board. Use a material with a lower loss tangent or a thicker board."] : ["ok", "The design is in the usual range of the model."],
          gain: p.gain, cuts: [["E-plane", d => p.gain(Math.min(d, 360 - d) * PI / 180, 0)], ["H-plane", d => p.gain(Math.min(d, 360 - d) * PI / 180, PI / 2)]],
          sweep: s11(p.zin, f, Math.min(0.6, p.bw * 6), q.z0, 201), z0: q.z0,
          draw() {
            const c = canvas(420, 300, "Patch antenna, top view"), k = 200 / Math.max(p.W, p.L), w = p.W * k, l = p.L * k, x = 200 - w / 2, y = 34, iy = isFinite(p.inset) ? p.inset * k : 0, fw = 12, g = 7;
            c.rect(x - 24, y - 18, w + 48, l + 58, "var(--diel)", "none"); c.rect(x, y, w, l, "var(--copper)", "none");
            if (iy) { c.rect(200 - fw / 2 - g, y + l - iy, g, iy, "var(--diel)", "none"); c.rect(200 + fw / 2, y + l - iy, g, iy, "var(--diel)", "none"); }
            c.rect(200 - fw / 2, y + l, fw, 40, "var(--copper)", "none"); c.dh(x, x + w, y + 22, "W = " + L(p.W), false); c.dv(x + w + 34, y, y + l, "L = " + L(p.L)); if (iy) { c.dv(200 + fw / 2 + g + 12, y + l - iy, y + l, "inset " + L(p.inset)); } c.text(200 + 12, y + l + 34, "feed", "start"); return c.g;
          }
        };
      }
    },
    dipole: {
      name: "Dipole", fields: [F(433, "MHz", [1, 6000, true]), { id: "mode", type: "seg", label: "Length", val: "res", opts: [["res", "Resonant half wave"], ["own", "Enter a length"]] }, { id: "len", label: "Total length", len: true, val: 330, min: 1, max: 1e6, show: q => q.mode === "own" }, dia(2), { id: "z0", label: "Feed impedance", unit: "Ω", val: 73, min: 10, max: 600, chips: [["50 Ω", 50], ["73 Ω", 73], ["300 Ω", 300]], more: true }],
      calc(q) {
        const f = q.f * 1e6, l = C0 / f, r = Math.max(q.d / 2e3, l * 1e-6), ln = q.mode === "own" ? q.len / 1e3 : A.resonant(f, Math.min(r, l * 0.02)); if (ln > 3.2 * l) return { bad: "This length is more than 3.2 wavelengths. Enter a shorter length." }; if (ln < 12 * r) return { bad: "The conductor is too thick for its length. Decrease the diameter." };
        const m = A.dipole(f, ln, r), rl = A.wireLoss(f, r) * ln / 2, eff = m.R / (m.R + rl), G = (t, p) => m.gain(t, p) * eff; let pk = 0; for (let i = 1; i < 180; i++) pk = Math.max(pk, G(i * PI / 180, 0));
        return {
          big: [["Total length", ...len(ln), `each arm ${L(ln / 2)}`], ["Impedance", zt(m.R, m.X), "Ω"], ["Gain", sig(db(pk), 3), "dBi"], ["VSWR", sig(vswr(m.R, m.X, q.z0), 3), "", `at ${sig(q.z0, 3)} Ω`]],
          rows: [["Length / wavelength", sig(ln / l, 4)], ["Wavelength", ...len(l)], ["Radiation efficiency", sig(eff * 100, 4), "%"], ["Gain relative to a half-wave dipole", sig(db(pk) - 2.15, 3), "dBd"]],
          status: ["ok", "Method-of-moments result for a straight wire in free space. The ground and near objects change it."], gain: G, cuts: [["Plane that contains the wire", d => G(d * PI / 180, 0)]], sweep: s11(x => { const z = A.dipole(x, ln, r); return [z.R, z.X]; }, f, 0.4, q.z0, 41), z0: q.z0,
          draw() { const c = canvas(420, 180, "Dipole"); c.line("M40 80H203M217 80H380", "var(--copper)", 7); c.dot(203, 80); c.dot(217, 80); c.line("M203 86V150M217 86V150", "var(--fg)"); c.dh(40, 380, 48, "L = " + L(ln)); c.dh(40, 203, 112, "L/2 = " + L(ln / 2), false); c.text(228, 146, "feed, with a balun", "start"); return c.g; }
        };
      }
    },
    monopole: {
      name: "Monopole", fields: [F(868, "MHz", [1, 6000, true]), { id: "mode", type: "select", label: "Length", val: "res", opts: [["res", "Resonant quarter wave"], ["58", "5/8 wave (maximum gain at the horizon)"], ["own", "Enter a length"]] }, { id: "len", label: "Height", len: true, val: 82, min: 0.5, max: 1e6, show: q => q.mode === "own" }, dia(2), { id: "z0", label: "Feed impedance", unit: "Ω", val: 50, min: 10, max: 600, more: true }],
      calc(q) {
        const f = q.f * 1e6, l = C0 / f, r = Math.max(q.d / 2e3, l * 1e-6), hh = q.mode === "own" ? q.len / 1e3 : q.mode === "58" ? 0.625 * l : A.resonant(f, Math.min(r, l * 0.02)) / 2; if (hh > 1.6 * l) return { bad: "This height is more than 1.6 wavelengths. Enter a shorter height." }; if (hh < 6 * r) return { bad: "The conductor is too thick for its height. Decrease the diameter." };
        const m = A.dipole(f, 2 * hh, r), R = m.R / 2, X = m.X / 2, eff = R / (R + A.wireLoss(f, r) * hh / 2), G = t => t > PI / 2 + 1e-6 ? 0 : 2 * m.gain(t, 0) * eff; let pk = 0, at = 0; for (let i = 1; i <= 90; i++) { const v = G(i * PI / 180); if (v > pk) { pk = v; at = 90 - i; } }
        return {
          big: [["Height", ...len(hh)], ["Impedance", zt(R, X), "Ω"], ["Gain", sig(db(pk), 3), "dBi", `at ${at}° above the ground plane`], ["VSWR", sig(vswr(R, X, q.z0), 3), "", `at ${sig(q.z0, 3)} Ω`]],
          rows: [["Height / wavelength", sig(hh / l, 4)], ["Wavelength", ...len(l)], ["Smallest useful ground radius", ...len(l / 4)], ["Radiation efficiency", sig(eff * 100, 4), "%"]],
          status: ["ok", "The result is for an infinite, perfect ground plane. A small ground plane tilts the beam up and decreases the gain at the horizon."], gain: G, cuts: [["Vertical plane", d => G(Math.min(d, 360 - d) * PI / 180)]], sweep: s11(x => { const z = A.dipole(x, 2 * hh, r); return [z.R / 2, z.X / 2]; }, f, 0.4, q.z0, 41), z0: q.z0,
          draw() { const c = canvas(420, 230, "Monopole above a ground plane"); c.rect(60, 178, 300, 9, "var(--gnd)", "none"); c.line("M210 170V24", "var(--copper)", 7); c.dot(210, 172); c.line("M210 187V215"); c.dv(244, 24, 176, "H = " + L(hh)); c.text(222, 216, "coaxial feed", "start"); c.text(66, 168, "ground plane", "start", "var(--faint)"); return c.g; }
        };
      }
    },
    yagi: {
      name: "Yagi-Uda", fields: [F(433, "MHz", [30, 3000, true]), { id: "n", label: "Number of directors", val: 4, min: 1, max: 10, int: true, slider: [1, 10] }, { id: "sd", label: "Director spacing", unit: "λ", val: 0.25, min: 0.08, max: 0.45, slider: [0.1, 0.4] }, { id: "sr", label: "Reflector spacing", unit: "λ", val: 0.2, min: 0.08, max: 0.35, more: true }, { id: "d", label: "Element diameter", len: true, val: 4, min: 0.1, max: 50, more: true }, { id: "opt", type: "check", label: "Optimise the element lengths", val: false, help: "Increases the gain and keeps the front-to-back ratio near 20 dB. This can take a few seconds." }],
      calc(q) {
        const f = q.f * 1e6, l = C0 / f, r = q.d / 2e3; if (r > 0.012 * l) return { bad: "The elements are too thick for this frequency. Decrease the diameter." };
        let p = A.yagiStart(f, q.n, q.sr, q.sd, r); if (q.opt) p = A.yagiOpt(f, p);
        const m = A.yagi(f, p), G = (t, ph) => m.gain(t, ph), g = A.front(m), fb = A.fb(m), n = p.dir.length > 5 ? 9 : 13, H = x => m.gain(PI / 2, x), E = x => m.gain(PI / 2 + x, 0);
        const names = ["Reflector", "Driven element", ...p.dir.map((_, i) => "Director " + (i + 1))], ls = [p.refl, p.driven, ...p.dir], xs = [0, p.sr, ...p.dir.map((_, i) => p.sr + p.sd * (i + 1))];
        const z = [m.R, m.X];
        return {
          big: [["Gain", sig(db(g), 3), "dBi", `${sig(db(g) - 2.15, 3)} dBd`], ["Front-to-back ratio", sig(db(fb), 3), "dB"], ["Boom length", ...len(xs[xs.length - 1])], ["Impedance", sig(m.R, 3), "Ω", "split dipole, resonant"]],
          rows: [["Beamwidth, E-plane", sig(A.beamwidth(E), 3), "°"], ["Beamwidth, H-plane", sig(A.beamwidth(H), 3), "°"], ["With a folded driven element", sig(4 * m.R, 3), "Ω"], ["Wavelength", ...len(l)]],
          table: [["Element", "Length", "Position on the boom"], ...names.map((t, i) => [t, L(ls[i]), L(xs[i])])],
          status: ["ok", "Method-of-moments result. The elements are insulated from the boom. A metal boom needs a length correction."], gain: G, cuts: [["E-plane", d => G(PI / 2 + d * PI / 180, 0)], ["H-plane", d => H(d * PI / 180)]],
          sweep: s11(x => { const y = A.yagi(x, p, n); return [y.R, y.X]; }, f, 0.12, z[0], q.n > 5 ? 25 : 49), z0: z[0],
          draw() { const c = canvas(460, 220, "Yagi-Uda antenna, top view"), k = 370 / xs[xs.length - 1], v = 150 / Math.max(...ls); c.line(`M45 100H${45 + xs[xs.length - 1] * k}`, "var(--faint)", 3); ls.forEach((e, i) => c.line(`M${45 + xs[i] * k} ${100 - e * v / 2}V${100 + e * v / 2}`, i === 1 ? "var(--s1)" : "var(--copper)", 6)); c.dh(45, 45 + xs[xs.length - 1] * k, 192, "Boom = " + L(xs[xs.length - 1]), false); c.line("M418 34h30m-7 -6l7 6l-7 6", "var(--fg)", 1.6); c.text(410, 38, "beam", "end"); return c.g; }
        };
      }
    },
    horn: {
      name: "Horn", fields: [F(10, "GHz", [1, 110, true]), { id: "mode", type: "seg", label: "Design method", val: "gain", opts: [["gain", "From gain"], ["dim", "From size"]] }, { id: "g", label: "Target gain", unit: "dBi", val: 20, min: 10, max: 30, slider: [12, 28], show: q => q.mode === "gain" }, { id: "wa", type: "select", label: "Waveguide", val: "auto", opts: [["auto", "Select from the frequency"], ["2.84x1.34", "WR-284 (2.6–3.95 GHz)"], ["1.872x0.872", "WR-187 (3.95–5.85 GHz)"], ["1.372x0.622", "WR-137 (5.85–8.2 GHz)"], ["0.9x0.4", "WR-90 (8.2–12.4 GHz)"], ["0.622x0.311", "WR-62 (12.4–18 GHz)"], ["0.42x0.17", "WR-42 (18–26.5 GHz)"], ["0.28x0.14", "WR-28 (26.5–40 GHz)"], ["0.148x0.074", "WR-15 (50–75 GHz)"], ["0.1x0.05", "WR-10 (75–110 GHz)"]] }, { id: "A", label: "Aperture width A (H-plane)", len: true, val: 106, min: 2, max: 2000, show: q => q.mode === "dim" }, { id: "B", label: "Aperture height B (E-plane)", len: true, val: 80, min: 2, max: 2000, show: q => q.mode === "dim" }, { id: "P", label: "Flare length", len: true, val: 90, min: 2, max: 5000, show: q => q.mode === "dim" }],
      calc(q) {
        const f = q.f * 1e9, l = C0 / f, wg = q.wa === "auto" ? (TYPES.horn.fields[3].opts.slice(1).map(o => o[0].split("x").map(v => v * 0.0254)).find(w => f / (C0 / 2 / w[0]) >= 1.2 && f / (C0 / 2 / w[0]) <= 1.95) || [0.75 * l, 0.36 * l]) : q.wa.split("x").map(v => v * 0.0254), [a, b] = wg;
        if (f < C0 / (2 * a)) return { bad: `The frequency is below the ${sig(C0 / 2 / a / 1e9, 3)} GHz cutoff of this waveguide.` };
        const d = q.mode === "gain" ? A.hornDims(f, 10 ** (q.g / 10), a, b) : { A: q.A / 1e3, B: q.B / 1e3, P: q.P / 1e3 }; if (!d) return { bad: "No optimum horn gives this gain with this waveguide. Increase the gain." }; if (d.A <= a || d.B <= b) return { bad: "The aperture must be larger than the waveguide." };
        const p = A.horn(f, a, b, d.A, d.B, d.P);
        return {
          big: [["Gain", sig(db(p.D), 3), "dBi", "before metal loss"], ["Aperture A × B", `${len(d.A, 3)[0]} × ${len(d.B, 3)[0]}`, len(d.A)[1]], ["Flare length", ...len(d.P)], ["Beamwidth E / H", `${sig(p.bwE, 3)} / ${sig(p.bwH, 3)}`, "°"]],
          rows: [["Aperture efficiency", sig(p.eff * 100, 3), "%"], ["Phase error, E-plane (s)", sig(p.se, 3), "λ"], ["Phase error, H-plane (t)", sig(p.sh, 3), "λ"], ["Waveguide", `${len(a, 4)[0]} × ${len(b, 4).join(" ")}`], ["Waveguide cutoff", sig(p.fc / 1e9, 4), "GHz"], ["Far-field distance", ...eng(2 * Math.max(d.A, d.B) ** 2 / l, "m", 3)]],
          status: p.se > 0.4 || p.sh > 0.6 ? ["warn", "The phase error is high. Make the horn longer or the aperture smaller."] : ["ok", "Numerical integration of the aperture field, with the quadratic phase error."], gain: p.gain, cuts: [["E-plane", x => p.gain(Math.min(x, 360 - x) * PI / 180, PI / 2)], ["H-plane", x => p.gain(Math.min(x, 360 - x) * PI / 180, 0)]],
          draw() { const c = canvas(440, 210, "Pyramidal horn, side view"), k = Math.min(230 / d.P, 130 / d.B), x = 70, y = 104, P = d.P * k, B = d.B * k / 2, bb = Math.max(b * k / 2, 4); c.line(`M${x - 40} ${y - bb}H${x}L${x + P} ${y - B}M${x - 40} ${y + bb}H${x}L${x + P} ${y + B}`, "var(--copper)", 4); c.line(`M${x + P} ${y - B}V${y + B}`, "var(--faint)", 1.3, { "stroke-dasharray": "4 4" }); c.dv(x + P + 20, y - B, y + B, "B = " + L(d.B)); c.dh(x, x + P, y + B + 14, "Flare = " + L(d.P), false); c.text(x - 40, y - bb - 10, "waveguide", "start", "var(--faint)"); return c.g; }
        };
      }
    },
    slot: {
      name: "Slot", fields: [F(5.8, "GHz", [0.1, 60, true]), { id: "w", label: "Slot width", len: true, val: 1, min: 0.01, max: 50, slider: [0.1, 5, true] }, { id: "cav", type: "check", label: "Cavity behind the slot (radiates on one side)", val: false }, { id: "z0", label: "Feed impedance", unit: "Ω", val: 50, min: 10, max: 600, more: true }],
      calc(q) {
        const f = q.f * 1e9, l = C0 / f, r = q.w / 4e3; if (r > 0.02 * l) return { bad: "The slot is too wide for this model. Use a width below 0.08 wavelengths." };
        const ln = A.resonant(f, r), k = q.cav ? 2 : 1, zs = x => { const m = A.dipole(x, ln, r), n = A.ETA ** 2 / 4 * k / (m.R ** 2 + m.X ** 2); return [m.R * n, -m.X * n]; }, z = zs(f), m = A.dipole(f, ln, r), G = (t, p) => { if (q.cav && Math.cos(p) < -1e-6 && Math.sin(t) > 1e-6) return 0; return m.gain(t, 0) * k; }, g = m.gain(PI / 2, 0) * k, off = z[0] > q.z0 ? ln / PI * Math.asin(Math.sqrt(q.z0 / z[0])) : NaN;
        return {
          big: [["Slot length", ...len(ln)], ["Impedance at the centre", sig(z[0], 3), "Ω"], ["Gain", sig(db(g), 3), "dBi"], [`Feed point for ${sig(q.z0, 3)} Ω`, ...(isFinite(off) ? len(off) : ["–", ""]), "from the end of the slot"]],
          rows: [["Length / wavelength", sig(ln / l, 4)], ["Slot width", ...len(q.w / 1e3)], ["Impedance of the equivalent dipole", sig(m.R, 3), "Ω"], ["Polarisation", "across the slot"]],
          status: ["ok", "Babinet's principle for a slot in a large, thin metal sheet in air. A board on the slot makes the correct length shorter."], gain: G, cuts: [["Plane that contains the slot", d => G(d > 180 ? (360 - d) * PI / 180 : d * PI / 180, d > 180 ? PI : 0)], ["Plane across the slot", d => G(PI / 2, d * PI / 180)]],
          sweep: s11(zs, f, 0.4, z[0], 61), z0: z[0],
          draw() { const c = canvas(420, 200, "Slot antenna in a metal sheet"); c.rect(30, 34, 360, 124, "var(--copper)", "none"); c.rect(80, 88, 260, 14, "var(--panel)", "none"); c.dh(80, 340, 70, "L = " + L(ln)); if (isFinite(off)) { const x = 80 + 260 * off / ln; c.dot(x, 88); c.dot(x, 102); c.text(x + 12, 128, "feed", "start"); } c.text(210, 180, "metal sheet", "middle", "var(--faint)"); return c.g; }
        };
      }
    },
    loop: {
      name: "Small loop", fields: [F(13.56, "MHz", [0.1, 500, true]), { id: "a", label: "Loop radius", len: true, val: 50, min: 1, max: 5000, slider: [5, 1000, true] }, { id: "n", label: "Number of turns", val: 1, min: 1, max: 50, int: true, slider: [1, 20] }, { id: "d", label: "Wire diameter", len: true, val: 1, min: 0.02, max: 100 }],
      calc(q) {
        const f = q.f * 1e6, a = q.a / 1e3, r = q.d / 2e3; if (r > a / 5) return { bad: "The wire is too thick for this loop." }; const p = A.loop(f, a, q.n, r); if (p.circ * q.n > 0.35) return { bad: "The wire is longer than about one third of a wavelength. The current is then not uniform and this model is not valid. Decrease the radius, the turns or the frequency." };
        const G = t => p.gain(t), g = p.D * p.eff, W = 2 * PI * f * p.L;
        return {
          big: [["Inductance", ...eng(p.L, "H", 4)], ["Tuning capacitor", ...eng(p.C, "F", 4), "for resonance"], ["Q without load", sig(p.Q, 3), "", `bandwidth ${engs(f / p.Q, "Hz", 3)}`], ["Gain", sig(db(g), 3), "dBi"]],
          rows: [["Radiation resistance", ...eng(p.Rr, "Ω", 3)], ["Loss resistance", ...eng(p.Rl, "Ω", 3)], ["Radiation efficiency", sig(p.eff * 100, 3), "%"], ["Reactance", sig(W, 4), "Ω"], ["Circumference / wavelength", sig(p.circ, 3)], ["Loop area", sig(PI * a * a * 1e4, 4), "cm²"]],
          status: ["warn", "The inductance is for closely wound turns. The loss does not include the proximity effect between turns, so the real Q of a multi-turn coil is lower."], gain: G, cuts: [["Plane that contains the loop axis", d => G(d * PI / 180)]],
          draw() { const c = canvas(420, 220, "Circular loop"); c.g.append(s("circle", { cx: 190, cy: 104, r: 76, fill: "none", stroke: "var(--copper)", "stroke-width": 6 })); c.rect(178, 170, 24, 20, "var(--panel)", "none"); c.dot(178, 180); c.dot(202, 180); c.line("M190 104L244 50", "var(--faint)"); c.text(282, 46, "a = " + L(a), "start"); c.text(190, 212, "feed"); return c.g; }
        };
      }
    },
    dish: {
      name: "Parabolic dish", fields: [F(12, "GHz", [0.5, 100, true]), { id: "D", label: "Dish diameter", len: true, val: 600, min: 20, max: 50000, slider: [100, 5000, true] }, { id: "fd", label: "Focal length / diameter (f/D)", val: 0.4, min: 0.25, max: 1.2, slider: [0.25, 1] }, { id: "tp", label: "Edge taper", unit: "dB", val: 11, min: 3, max: 25, help: "Power at the dish edge compared with the centre. About 10 to 12 dB gives the maximum gain.", more: true }, { id: "rms", label: "Surface error (RMS)", unit: "mm", val: 0.3, min: 0, max: 20, more: true }, { id: "ot", label: "Other efficiency (blockage, feed loss)", unit: "%", val: 90, min: 20, max: 100, more: true }],
      calc(q) {
        const f = q.f * 1e9, D = q.D / 1e3; if (D < 5 * C0 / f) return { bad: "The dish must be at least five wavelengths wide for this model." }; if (D > 800 * C0 / f) return { bad: "This tool calculates dishes up to 800 wavelengths." };
        const p = A.dish(f, D, q.fd, q.tp, q.rms / 1e3, q.ot / 100), zoom = Math.max(1, Math.floor(30 / (p.bw * 1.5)));
        return {
          big: [["Gain", sig(db(p.G), 4), "dBi"], ["Beamwidth", sig(p.bw, 3), "°", "between the −3 dB points"], ["Focal length", ...len(p.F)], ["Total efficiency", sig(p.eta * 100, 3), "%"]],
          rows: [["Dish depth", ...len(p.depth)], ["Feed half angle", sig(p.th0 * 180 / PI, 3), "°"], ["Taper efficiency", sig(p.et * 100, 3), "%"], ["Spillover efficiency", sig(p.es * 100, 3), "%"], ["Surface efficiency (Ruze)", sig(p.er * 100, 3), "%"], ["First sidelobe", sig(p.sll, 3), "dB"], ["Far-field distance", ...eng(2 * D * D / p.l, "m", 3)]],
          status: p.er < 0.8 ? ["warn", "The surface error decreases the gain by more than 1 dB. A better surface is necessary at this frequency."] : ["ok", "Numerical integration of the aperture field. Blockage is only in the “other efficiency” value."], gain: t => p.gain(t / zoom), cuts: [["Pattern", d => { const t = Math.min(d, 360 - d) / zoom; return p.gain(t * PI / 180); }]], zoom,
          draw() { const c = canvas(420, 230, "Parabolic dish, side view"), H = 150, k = H / D, x0 = 110, fx = x0 + p.F * k; let d = ""; for (let i = -30; i <= 30; i++) { const y = i / 30 * D / 2; d += (i > -30 ? "L" : "M") + (x0 + y * y / (4 * p.F) * k) + " " + (104 - y * k); } c.line(d, "var(--copper)", 5); const xe = x0 + p.depth * k; c.line(`M${xe} ${104 - H / 2}L${fx} 104L${xe} ${104 + H / 2}`, "var(--flux)", 1.2, { "stroke-dasharray": "4 4" }); c.dot(fx, 104); c.text(fx + 10, 99, "feed", "start"); c.dv(58, 104 - H / 2, 104 + H / 2, "", true); c.text(58, 104 - H / 2 - 12, "D = " + L(D)); c.dh(x0, fx, 206, "f = " + L(p.F), true); return c.g; }
        };
      }
    }
  };

  /* ---------------------------------------- page */
  const pol = Charts.polar($("#polar")), p3 = Charts.pattern3d($("#p3d")), cs = Charts.chart($("#c-s"));
  function show() {
    let r; try { r = TYPES[cur].calc(fm.st); } finally { $("#busy").hidden = true; }
    $("#out").hidden = !!r.bad; msg($("#status"), ...(r.bad ? ["bad", r.bad] : r.status)); if (r.bad) return;
    big($("#big"), r.big); rows($("#rows"), r.rows); $("#draw").replaceChildren(r.draw());
    $("#t-panel").hidden = !r.table; if (r.table) $("#table").replaceChildren(h("thead", {}, h("tr", {}, ...r.table[0].map((t, i) => h("th", { class: i ? "n" : null, text: t })))), h("tbody", {}, ...r.table.slice(1).map(w => h("tr", {}, ...w.map((t, i) => h("td", { class: i ? "n" : null, text: t }))))));
    pol.set({ series: r.cuts.map(([name, fn]) => ({ name, fn })), floor: 30 }); p3.set(r.gain, 25);
    $("#zoom").textContent = r.zoom > 1 ? `The beam is narrow. All angles in both figures are multiplied by ${r.zoom}, so read ${r.zoom}° as 1°.` : "";
    $("#s-panel").hidden = !r.sweep;
    if (r.sweep) { const w = r.sweep, u = w.x[0] >= 1e9 ? [1e9, "GHz"] : [1e6, "MHz"]; cs.set({ height: 270, x: { label: `Frequency (${u[1]})`, fmt: v => String(+v.toPrecision(5)) }, y: { label: "S11 (dB)", min: Math.min(-20, Math.max(-40, Math.min(...w.y))), max: 0 }, series: [{ name: "S11", x: w.x.map(v => v / u[0]), y: w.y, c: 1 }], h: [{ y: 20 * Math.log10(1 / 3), label: "VSWR 2" }], band: w.w ? [{ x0: w.w[0] / u[0], x1: w.w[1] / u[0] }] : [] }); $("#s-note").textContent = `Reference impedance ${sig(r.z0, 3)} Ω.` + (w.w && w.w[0] > w.x[0] && w.w[1] < w.x[w.x.length - 1] ? ` Bandwidth for VSWR 2: ${engs(w.w[1] - w.w[0], "Hz", 3)}.` : ""); }
  }
  function update() { clearTimeout(timer); const slow = cur === "yagi" && fm.st.opt; $("#busy").hidden = !slow; timer = setTimeout(show, slow ? 60 : 15); }
  UI.tabs($("#tabs"), Object.entries(TYPES).map(([k, t]) => [k, t.name]), id => {
    const first = cur === null; cur = id; const el = $("#inputs"); el.replaceChildren();
    if (!first) { const u = new URLSearchParams(location.search).get("units"), p = new URLSearchParams(); if (id !== "patch") p.set("type", id); if (u) p.set("units", u); const x = p.toString(); try { history.replaceState(null, "", x ? "?" + x : location.pathname); } catch { /* file: pages */ } }
    fm = form(el, TYPES[id].fields, () => update(), { link: TYPES[id].link }); $("#in-title").textContent = TYPES[id].name; update();
  }, "type");
  $("#pane").setAttribute("role", "tabpanel");
  toolbar($("#bar"), { forms: () => [fm], units: true, text: () => asText(TYPES[cur].name + " antenna, electronics101.online", $("#big"), $("#rows")) + ($("#t-panel").hidden ? "" : "\n" + [...$("#table").rows].map(r => [...r.cells].map(c => c.textContent).join("\t")).join("\n")) });
})();
