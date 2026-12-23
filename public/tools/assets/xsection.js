/* Electronics 101 tools: laminate data and the to-scale cross-section with the computed electric field. */
(function (g) {
  "use strict";
  // Nominal data-sheet values near 10 GHz. "design" is the maker's design Dk where it differs from the process Dk.
  const MATERIALS = [
    { id: "fr4", name: "FR-4 (generic)", er: 4.4, tand: 0.02, h: 1.6, note: "Low cost. The loss is high above about 3 GHz." },
    { id: "ro4003c", name: "Rogers RO4003C", er: 3.38, design: 3.55, tand: 0.0027, h: 0.508, note: "Common RF laminate. The process is similar to FR-4." },
    { id: "ro4350b", name: "Rogers RO4350B", er: 3.48, design: 3.66, tand: 0.0037, h: 0.508, note: "Similar to RO4003C, with a UL 94 V-0 rating." },
    { id: "rt5880", name: "Rogers RT/duroid 5880", er: 2.2, tand: 0.0009, h: 0.508, note: "PTFE. Very low loss, usable at millimetre-wave frequencies." },
    { id: "rt5870", name: "Rogers RT/duroid 5870", er: 2.33, tand: 0.0012, h: 0.508, note: "PTFE with glass microfibre. Low loss." },
    { id: "rt6002", name: "Rogers RT/duroid 6002", er: 2.94, tand: 0.0012, h: 0.508, note: "Low loss with good thermal stability." },
    { id: "ro3003", name: "Rogers RO3003", er: 3.0, tand: 0.001, h: 0.508, note: "Ceramic PTFE. Dk is stable with temperature." },
    { id: "ro3006", name: "Rogers RO3006", er: 6.15, tand: 0.002, h: 0.635, note: "Medium Dk for smaller circuits." },
    { id: "ro3010", name: "Rogers RO3010", er: 10.2, tand: 0.0022, h: 0.635, note: "High Dk for small circuits." },
    { id: "ad255c", name: "Arlon AD255C", er: 2.55, tand: 0.0014, h: 0.762, note: "Low-loss PTFE for antennas." },
    { id: "25n", name: "Arlon 25N", er: 3.38, tand: 0.0025, h: 0.508, note: "Glass-reinforced ceramic laminate." },
    { id: "tly5", name: "Taconic TLY-5", er: 2.2, tand: 0.0009, h: 0.508, note: "PTFE and woven glass. Very low loss." },
    { id: "rf35", name: "Taconic RF-35", er: 3.5, tand: 0.0018, h: 0.508, note: "Ceramic-filled PTFE." },
    { id: "astra", name: "Isola Astra MT77", er: 3.0, tand: 0.0017, h: 0.508, note: "Low loss, for millimetre-wave boards." },
    { id: "itera", name: "Isola I-Tera MT40", er: 3.45, tand: 0.0031, h: 0.508, note: "Low loss, for high-speed digital and RF boards." },
    { id: "alumina", name: "Alumina 99.6 %", er: 9.9, tand: 0.0001, h: 0.635, note: "Ceramic for thin-film circuits." }
  ];
  const { s, h } = g.UI, F = g.E101Field;

  /* crossSection(el).set(shape, mode, fmt) ; shape as in field.js, mode "even" | "odd", fmt(mm) -> [value, unit] */
  function crossSection(el, height) {
    el.classList.add("fig");
    const svg = s("svg", { role: "img" }), leg = h("div", { class: "legend" });
    el.append(leg, svg);
    let job = null;
    function draw() {
      if (!job || !el.clientWidth) return;
      const { p, mode, fmt } = job, W = el.clientWidth, sl = p.type === "sl", pair = p.gap != null;
      const r = F.solve(p, mode, { q: 1 }), x0 = pair ? p.gap / 2 : -p.w / 2, x1 = x0 + p.w, sg = mode === "odd" ? -1 : 1;
      // view window in mm, one scale for both axes
      const top = sl ? p.b : p.h + p.t + Math.max(1.3 * p.h, 0.35 * p.w), half = x1 + 1.6 * (sl ? p.b : p.h), gm = 0.09 * top;
      const pad = 26, tall = top + gm * (sl ? 2 : 1), H = Math.max(170, Math.min(height || 300, (W - 2 * pad) / (2 * half) * tall + 2 * pad));
      const k = Math.min((W - 2 * pad) / (2 * half), (H - 2 * pad) / tall);
      const hw = Math.min((W - 2 * pad) / (2 * k), half * 2.4), X = x => W / 2 + x * k, y00 = H - pad - gm * k, Y = y => y00 - y * k;
      const find = (A, v) => { let a = 0, b = A.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (A[m] <= v) a = m; else b = m; } return a; };
      const V = (x, y) => {
        const q = x < 0 ? sg : 1; x = Math.abs(x);
        if (y <= 0 || x >= r.X[r.nx - 1] || y >= r.Y[r.ny - 1]) return 0;
        const i = find(r.X, x), j = find(r.Y, y), u = (x - r.X[i]) / (r.X[i + 1] - r.X[i]), v = (y - r.Y[j]) / (r.Y[j + 1] - r.Y[j]), o = j * r.nx + i;
        return q * ((r.V[o] * (1 - u) + r.V[o + 1] * u) * (1 - v) + (r.V[o + r.nx] * (1 - u) + r.V[o + r.nx + 1] * u) * v);
      };
      const e = Math.min(p.h, p.w) * 0.012, E = (x, y) => [(V(x - e, y) - V(x + e, y)) / (2 * e), (V(x, y - e) - V(x, y + e)) / (2 * e)];

      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("height", H);
      svg.setAttribute("aria-label", `${sl ? "Stripline" : "Microstrip"} cross-section, drawn to scale, with electric field lines`);
      svg.replaceChildren();
      const rect = (a, b, c, d, f, x) => svg.append(s("rect", { x: X(a), y: Y(d), width: (b - a) * k, height: Math.max((d - c) * k, 1.5), fill: f, ...x }));
      rect(-hw, hw, 0, sl ? p.b : p.h, "var(--diel)");
      // field strength as one translucent hue
      const nx = 200, ny = Math.round(nx * top / (2 * hw)) || 1, cv = document.createElement("canvas"); cv.width = nx; cv.height = ny;
      const c = cv.getContext("2d"), im = c.createImageData(nx, ny), ref = 1.1 / p.h, [cr, cg, cb] = document.documentElement.dataset.theme === "light" ? [2, 110, 150] : [90, 225, 245];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const [a, b] = E(-hw + (i + 0.5) / nx * 2 * hw, top * (1 - (j + 0.5) / ny)), o = (j * nx + i) * 4;
        im.data[o] = cr; im.data[o + 1] = cg; im.data[o + 2] = cb; im.data[o + 3] = 120 * Math.min(1, Math.hypot(a, b) / ref);
      }
      c.putImageData(im, 0, 0);
      svg.append(s("image", { href: cv.toDataURL(), x: X(-hw), y: Y(top), width: 2 * hw * k, height: top * k, preserveAspectRatio: "none" }));

      // field lines: equal flux between neighbours, traced from the trace surface
      const per = [], st = 60, off = Math.min(p.t, p.w) * 0.05 + e;
      const edge = (a, b, c2, d, nX, nY) => { for (let i = 0; i < st; i++) { const t = (i + 0.5) / st, x = a + (c2 - a) * t, y = b + (d - b) * t, q = E(x + nX * 2 * off, y + nY * 2 * off); per.push([x + nX * off, y + nY * off, Math.max(0, q[0] * nX + q[1] * nY) * Math.hypot(c2 - a, d - b) / st * (y + nY * off < p.h || sl ? p.er : 1)]); } };
      const xl = pair ? x0 : 0;
      edge(xl, p.h, x1, p.h, 0, -1); edge(x1, p.h, x1, p.h + p.t, 1, 0); edge(x1, p.h + p.t, xl, p.h + p.t, 0, 1); if (pair) edge(x0, p.h + p.t, x0, p.h, -1, 0);
      const tot = per.reduce((a, q) => a + q[2], 0), N = pair ? 20 : 12; let acc = 0, nxt = tot / N / 2;
      const inside = (x, y) => { const a = Math.abs(x); return y > p.h && y < p.h + p.t && a < x1 && a > (pair ? x0 : -1); };
      for (const q of per) {
        acc += q[2]; if (acc < nxt) continue;
        while (nxt <= acc) nxt += tot / N;
        let x = q[0], y = q[1], d = `M${X(x).toFixed(1)} ${Y(y).toFixed(1)}`, dm = `M${X(-x).toFixed(1)} ${Y(y).toFixed(1)}`; const ds = top / 160;
        for (let i = 0; i < 900; i++) {
          let [a, b] = E(x, y), m = Math.hypot(a, b); if (!(m > 1e-9)) break;
          [a, b] = E(x + a / m * ds / 2, y + b / m * ds / 2); m = Math.hypot(a, b) || 1;
          x += a / m * ds; y += b / m * ds;
          const end = y <= 0 || (sl && y >= p.b) || (i > 3 && inside(x, y)); if (end) y = Math.max(0, Math.min(y, sl ? p.b : y));
          d += `L${X(x).toFixed(1)} ${Y(y).toFixed(1)}`; dm += `L${X(-x).toFixed(1)} ${Y(y).toFixed(1)}`;
          if (end || Math.abs(x) > hw || y > top) break;
        }
        for (const z of [d, dm]) svg.append(s("path", { d: z, fill: "none", stroke: "var(--flux)", "stroke-width": 1.2, opacity: 0.75 }));
      }
      // copper last, so that every line ends on metal
      rect(-hw, hw, -gm, 0, "var(--gnd)"); if (sl) rect(-hw, hw, p.b, p.b + gm, "var(--gnd)");
      for (const q of pair ? [1, -1] : [1]) rect(q > 0 ? x0 : -x1, q > 0 ? x1 : -x0, p.h, p.h + p.t, "var(--copper)", { stroke: "var(--fg)", "stroke-width": 0.6 });

      const halo = { stroke: "var(--panel)", "stroke-width": 4, "paint-order": "stroke", "stroke-linejoin": "round" };
      const T = (x, y, t, a) => { const q = s("text", { x, y, "text-anchor": a || "middle", "font-size": 13, "font-weight": 600, fill: "var(--fg)", ...halo }); q.textContent = t; svg.append(q); };
      const L = d => svg.append(s("path", { d, stroke: "var(--fg)", "stroke-width": 1.2, fill: "none" }));
      const dimH = (a, b, y, t) => { L(`M${X(a)} ${y - 5}v10M${X(b)} ${y - 5}v10M${X(a)} ${y}H${X(b)}`); T((X(a) + X(b)) / 2, y - 9, t); };
      const dimV = (x, a, b, t) => { L(`M${x - 5} ${Y(a)}h10M${x - 5} ${Y(b)}h10M${x} ${Y(a)}V${Y(b)}`); T(x + 10, (Y(a) + Y(b)) / 2 + 5, t, "start"); };
      const f = v => fmt(v, 3).join(" "), yd = Y(p.h + p.t) - 14;
      dimH(x0, x1, yd, "W = " + f(p.w));
      if (pair) T(X(0), Y(p.h) + 24, "S = " + f(p.gap));
      const xv = Math.min(X(hw) - 100, X(x1) + Math.max(34, 0.5 * p.h * k)); dimV(xv, 0, p.h, "h = " + f(p.h));
      T(X(-hw) + 10, Y(Math.min(p.h, sl ? p.b : p.h) / 2) + 5, "εr = " + g.UI.sig(p.er, 3), "start");
      T(X(-hw) + 10, sl ? Y(p.b) + 20 : Y(p.h) - 10, sl ? "t = " + f(p.t) : "air", "start");
      const key = (c2, t, line) => h("span", {}, h("i", line ? { style: `border-color:${c2}` } : { class: "sq", style: `background:${c2}` }), t);
      leg.replaceChildren(key("var(--copper)", "Copper"), key("var(--diel)", "Dielectric"), key("var(--flux)", "Electric field lines, equal flux between lines", true));
    }
    g.UI.redraw.add(draw); let w = 0;
    new ResizeObserver(() => { if (el.clientWidth !== w) { w = el.clientWidth; draw(); } }).observe(el);
    return { set(p, mode, fmt) { job = { p, mode, fmt }; draw(); } };
  }
  g.XS = { MATERIALS, crossSection };
})(globalThis);
