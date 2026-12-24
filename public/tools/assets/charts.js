/* Electronics 101 tools: figures. Line chart, polar cut, 3D pattern, Smith chart, ladder circuit. */
(function (g) {
  "use strict";
  const { h, s, css, sig, save, redraw } = g.UI, root = document.documentElement;
  const col = c => `var(--s${c || 1})`;

  function ticks(a, b, log, n) {
    if (log) {
      const o = [], d = Math.log10(b / a), m = d > 5 ? [1] : d > 1.6 ? [1, 2, 5] : [1, 1.5, 2, 3, 4, 5, 6, 8];
      for (let e = Math.floor(Math.log10(a)); e <= Math.ceil(Math.log10(b)); e++) for (const k of m) { const v = k * 10 ** e; if (v >= a * 0.9999 && v <= b * 1.0001) o.push(v); }
      const st = Math.ceil(o.length / n);
      return st <= 1 ? o : d > 1.6 ? o.filter(v => v.toExponential()[0] === "1") : o.filter((_, i) => i % st === 0);
    }
    const r = (b - a) / n, p = 10 ** Math.floor(Math.log10(r)), st = [1, 2, 2.5, 5, 10].find(m => m * p >= r * 0.999) * p, o = [];
    for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-9; v += st) o.push(Math.abs(v) < st * 1e-9 ? 0 : v);
    return o;
  }

  /* chart(el).set({x:{label,log,min,max,fmt,tip}, y:{...}, series:[{name,x,y,c,dash}], h:[{y,label,bad,below}],
     v:[{x,label}], band:[{x0,x1}], height}) */
  function chart(el) {
    el.classList.add("fig");
    const leg = h("div", { class: "legend" }), svg = s("svg", { role: "img" }), tip = h("div", { class: "tip", hidden: true });
    const id = "k" + (chart.n = (chart.n || 0) + 1);
    el.append(leg, svg, tip);
    let o = null, G = null;
    function draw() {
      if (!o || el.clientWidth < 120) return;
      const W = el.clientWidth, H = o.height || 280, L = 60, R = 18, T = 12, B = 44, X = o.x, Y = o.y;
      let y0 = Y.min ?? Infinity, y1 = Y.max ?? -Infinity;
      for (const q of o.series) for (const v of q.y) if (isFinite(v)) { if (Y.min == null && v < y0) y0 = v; if (Y.max == null && v > y1) y1 = v; }
      if (Y.log) { if (Y.min == null) y0 /= 1.3; if (Y.max == null) y1 *= 1.3; }
      else { const p = (y1 - y0 || Math.abs(y1) || 1) * 0.07; if (Y.min == null) y0 -= p; if (Y.max == null) y1 += p; }
      const x0 = X.min ?? Math.min(...o.series.map(q => q.x[0])), x1 = X.max ?? Math.max(...o.series.map(q => q.x[q.x.length - 1]));
      const fx = v => L + (X.log ? Math.log(v / x0) / Math.log(x1 / x0) : (v - x0) / (x1 - x0)) * (W - L - R);
      const fy = v => H - B - (Y.log ? Math.log(v / y0) / Math.log(y1 / y0) : (v - y0) / (y1 - y0)) * (H - T - B);
      const fmx = X.fmt || (v => String(+v.toPrecision(4)).replace("-", "−")), fmy = Y.fmt || (v => String(+v.toPrecision(4)).replace("-", "−"));
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("height", H);
      svg.setAttribute("aria-label", `${Y.label} against ${X.label}`);
      svg.replaceChildren(s("defs", {}, s("clipPath", { id }, s("rect", { x: L, y: T, width: W - L - R, height: H - T - B }))));
      const tx = (x, y, t, a, c) => { const e = s("text", { x, y, "text-anchor": a, fill: c || "var(--faint)", "font-size": 11.5 }); e.textContent = t; svg.append(e); return e; };
      for (const b of o.band || []) { const a = Math.max(fx(b.x0), L), c = Math.min(fx(b.x1), W - R); if (c > a) svg.append(s("rect", { x: a, y: T, width: c - a, height: H - T - B, fill: "var(--accent)", opacity: 0.08 })); }
      for (const v of ticks(y0, y1, Y.log, 6)) { svg.append(s("line", { x1: L, x2: W - R, y1: fy(v), y2: fy(v), stroke: "var(--grid)" })); tx(L - 8, fy(v) + 4, fmy(v), "end"); }
      for (const v of ticks(x0, x1, X.log, Math.max(3, Math.floor((W - L) / 80)))) { svg.append(s("line", { y1: T, y2: H - B, x1: fx(v), x2: fx(v), stroke: "var(--grid)" })); const e = fx(v) > W - 40; tx(e ? W - 2 : fx(v), H - B + 17, fmx(v), e ? "end" : "middle"); }
      svg.append(s("line", { x1: L, x2: W - R, y1: H - B, y2: H - B, stroke: "var(--axis)" }));
      tx((L + W - R) / 2, H - 6, X.label, "middle");
      tx(0, 0, Y.label, "middle").setAttribute("transform", `translate(13 ${(T + H - B) / 2}) rotate(-90)`);
      const pl = s("g", { "clip-path": `url(#${id})` }); svg.append(pl);
      for (const q of o.series) {
        let d = "", pen = false;
        for (let i = 0; i < q.x.length; i++) {
          if (!isFinite(q.y[i])) { pen = false; continue; }
          d += (pen ? "L" : "M") + fx(q.x[i]).toFixed(1) + " " + Math.max(-1e4, Math.min(1e4, fy(q.y[i]))).toFixed(1); pen = true;
        }
        pl.append(s("path", { d, fill: "none", stroke: col(q.c), "stroke-width": 2, "stroke-linejoin": "round", "stroke-dasharray": q.dash }));
      }
      for (const m of o.h || []) {
        const y = fy(m.y); if (!(y >= T - 1 && y <= H - B + 1)) continue;
        svg.append(s("line", { x1: L, x2: W - R, y1: y, y2: y, stroke: m.bad ? "var(--bad)" : "var(--fg)", "stroke-dasharray": "5 4", "stroke-width": 1.3, opacity: 0.8 }));
        if (m.label) tx(W - R - 4, m.below || y - 6 < T + 8 ? y + 15 : y - 6, m.label, "end", "var(--muted)");
      }
      (o.v || []).forEach((m, i) => {
        const x = fx(m.x); if (!(x >= L && x <= W - R)) return;
        const left = x > W * 0.72;
        svg.append(s("line", { x1: x, x2: x, y1: T, y2: H - B, stroke: "var(--fg)", "stroke-dasharray": "2 4", opacity: 0.7 }));
        if (m.label) tx(left ? x - 6 : x + 6, T + 12 + (i % 3) * 15, m.label, left ? "end" : "start", "var(--muted)");
      });
      const hair = s("line", { y1: T, y2: H - B, stroke: "var(--axis)", visibility: "hidden" });
      const dots = o.series.map(q => s("circle", { r: 4.5, fill: col(q.c), stroke: "var(--panel)", "stroke-width": 2, visibility: "hidden" }));
      svg.append(hair, ...dots);
      leg.hidden = o.series.length < 2;
      leg.replaceChildren(...o.series.map(q => h("span", {}, h("i", { style: `border-color:${col(q.c)};border-top-style:${q.dash ? "dashed" : "solid"}` }), q.name)));
      G = { fx, fy, hair, dots, x0, x1, L, R, W, H, B, T, fmx, fmy };
    }
    const off = () => { tip.hidden = true; if (G) [G.hair, ...G.dots].forEach(d => d.setAttribute("visibility", "hidden")); };
    svg.addEventListener("pointermove", e => {
      if (!G) return;
      const px = e.clientX - svg.getBoundingClientRect().left;
      if (px < G.L || px > G.W - G.R) return off();
      const t = (px - G.L) / (G.W - G.L - G.R), xv = o.x.log ? G.x0 * (G.x1 / G.x0) ** t : G.x0 + t * (G.x1 - G.x0);
      let sx = null;
      const lines = o.series.map((q, k) => {
        let a = 0, b = q.x.length - 1;
        while (b - a > 1) { const m = (a + b) >> 1; if (q.x[m] < xv) a = m; else b = m; }
        const i = Math.abs(q.x[a] - xv) < Math.abs(q.x[b] - xv) ? a : b, y = q.y[i], yy = G.fy(y), vis = yy >= G.T && yy <= G.H - G.B;
        if (sx == null) sx = q.x[i];
        G.dots[k].setAttribute("visibility", vis ? "visible" : "hidden");
        if (vis) { G.dots[k].setAttribute("cx", G.fx(q.x[i])); G.dots[k].setAttribute("cy", yy); }
        return h("div", {}, h("i", { style: `border-color:${col(q.c)}` }), h("b", { text: (o.y.tip || G.fmy)(y) }), " " + q.name);
      });
      G.hair.setAttribute("x1", G.fx(sx)); G.hair.setAttribute("x2", G.fx(sx)); G.hair.setAttribute("visibility", "visible");
      tip.replaceChildren(h("div", { text: (o.x.tip || G.fmx)(sx) }), ...lines); tip.hidden = false;
      const w = tip.offsetWidth, x = G.fx(sx);
      tip.style.left = Math.max(0, x + 14 + w > G.W ? x - 14 - w : x + 14) + "px"; tip.style.top = svg.getBoundingClientRect().top - el.getBoundingClientRect().top + 16 + "px";
    });
    svg.addEventListener("pointerleave", off);
    new ResizeObserver(draw).observe(el);
    return {
      set(n) { o = n; draw(); },
      csv(name) {
        const q = o.series;
        save(name, [[o.x.label, ...q.map(a => a.name)].map(t => `"${t}"`).join(","), ...Array.from(q[0].x, (x, i) => [x, ...q.map(a => a.y[i])].join(","))].join("\n"), "text/csv");
      }
    };
  }

  /* polar(el).set({series:[{name, fn(degrees) -> linear gain, c}], floor}) ; 0 degrees is at the top */
  function polar(el) {
    el.classList.add("fig");
    const leg = h("div", { class: "legend" }), svg = s("svg", { viewBox: "0 0 400 392", role: "img", "aria-label": "Radiation pattern, polar plot in dB" });
    svg.style.cssText = "max-width:430px;margin:0 auto"; el.append(leg, svg);
    return { set(o) {
      const cx = 200, cy = 196, R = 158, fl = o.floor || 30; let mx = 1e-12;
      const D = o.series.map(q => Array.from({ length: 361 }, (_, d) => { const v = q.fn(d); mx = Math.max(mx, v); return v; }));
      const T = (x, y, t, a, z, c) => { const e = s("text", { x, y, "text-anchor": a, "font-size": z, fill: c }); e.textContent = t; svg.append(e); };
      svg.replaceChildren();
      for (let k = 0; k < 3; k++) svg.append(s("circle", { cx, cy, r: R * (1 - k / 3), fill: "none", stroke: k ? "var(--grid)" : "var(--axis)" }));
      for (let d = 0; d < 360; d += 30) {
        const a = d * Math.PI / 180;
        svg.append(s("line", { x1: cx, y1: cy, x2: cx + R * Math.sin(a), y2: cy - R * Math.cos(a), stroke: "var(--grid)" }));
        T(cx + (R + 18) * Math.sin(a), cy - (R + 14) * Math.cos(a) + 4, (d > 180 ? "−" + (360 - d) : d) + "°", "middle", 11.5, "var(--faint)");
      }
      D.forEach((a, k) => {
        const d = a.map((v, i) => { const q = Math.max(0, 1 + 10 * Math.log10(Math.max(v / mx, 1e-9)) / fl) * R, t = i * Math.PI / 180; return (i ? "L" : "M") + (cx + q * Math.sin(t)).toFixed(1) + " " + (cy - q * Math.cos(t)).toFixed(1); }).join("");
        svg.append(s("path", { d: d + "Z", fill: col(k + 1), "fill-opacity": 0.1, stroke: col(k + 1), "stroke-width": 2, "stroke-linejoin": "round" }));
      });
      for (let k = 0; k < 3; k++) T(cx + 5, cy - R * (1 - k / 3) + 13, k ? `−${fl * k / 3} dB` : "0 dB", "start", 10.5, "var(--muted)");
      leg.hidden = o.series.length < 2;
      leg.replaceChildren(...o.series.map((q, k) => h("span", {}, h("i", { style: `border-color:${col(k + 1)}` }), q.name)));
    } };
  }

  /* pattern3d(el).set(gain(theta, phi), floor in dB) */
  function pattern3d(el, res) {
    el.classList.add("fig");
    const cv = h("canvas", { role: "img", tabindex: 0, "aria-label": "3D radiation pattern. Drag, or use the arrow keys, to turn it." });
    cv.style.cssText = "touch-action:pan-y;cursor:grab"; el.append(cv);
    let az = 0.7, tilt = 0.42, M = null; const [NT, NP] = res || [45, 60];
    function draw() {
      if (!M || !el.clientWidth) return;
      const W = el.clientWidth, H = Math.min(400, Math.max(280, W * 0.8)), dpr = devicePixelRatio || 1, c = cv.getContext("2d");
      cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + "px"; c.scale(dpr, dpr);
      const S = Math.min(W, H) * 0.4, ca = Math.cos(az), sa = Math.sin(az), ce = Math.cos(tilt), se = Math.sin(tilt);
      const P = ([x, y, z]) => { const a = x * ca - y * sa, b = x * sa + y * ca; return [W / 2 + a * S, H / 2 + (b * se - z * ce) * S, b * ce + z * se]; };
      const lt = root.dataset.theme === "light", ramp = lt ? [[214, 232, 240], [2, 132, 168], [7, 60, 90]] : [[24, 52, 76], [6, 163, 194], [190, 245, 253]];
      c.font = "12px Sora,sans-serif";
      const axes = [[[1.18, 0, 0], "x"], [[0, 1.18, 0], "y"], [[0, 0, 1.18], "z"]].map(q => [P(q[0]), q[1]]), O = P([0, 0, 0]);
      const axis = ([p, l]) => { c.strokeStyle = css("--axis"); c.lineWidth = 1; c.beginPath(); c.moveTo(O[0], O[1]); c.lineTo(p[0], p[1]); c.stroke(); c.fillStyle = css("--muted"); c.fillText(l, p[0] + 4, p[1] + 4); };
      axes.filter(a => a[0][2] < 0).forEach(axis);
      const pts = M.p.map(P), F = [];
      for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) { const a = i * (NP + 1) + j, q = [a, a + 1, a + NP + 2, a + NP + 1], v = (M.v[a] + M.v[a + NP + 2]) / 2; if (v > 0.002) F.push([q, pts[q[0]][2] + pts[q[2]][2], v]); }
      F.sort((a, b) => a[1] - b[1]);
      c.lineWidth = 0.6; c.strokeStyle = lt ? "rgba(255,255,255,.35)" : "rgba(7,11,20,.35)";
      for (const [q, , v] of F) {
        const k = v * 2, n = k < 1 ? 0 : 1, t = k - n;
        c.fillStyle = `rgb(${ramp[n].map((x, i) => Math.round(x + (ramp[n + 1][i] - x) * t)).join(",")})`;
        c.beginPath(); q.forEach((m, i) => i ? c.lineTo(pts[m][0], pts[m][1]) : c.moveTo(pts[m][0], pts[m][1])); c.closePath(); c.fill(); c.stroke();
      }
      axes.filter(a => a[0][2] >= 0).forEach(axis);
      c.fillStyle = css("--muted"); c.fillText(`Peak ${sig(10 * Math.log10(M.peak), 3)} dBi. Centre is ${M.floor} dB below the peak.`, 6, H - 8);
    }
    const turn = (a, b) => { az += a; tilt = Math.max(-1.5, Math.min(1.5, tilt + b)); draw(); };
    let at = null;
    cv.addEventListener("pointerdown", e => { at = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", e => { if (at) { turn(-(e.clientX - at[0]) * 0.01, (e.clientY - at[1]) * 0.01); at = [e.clientX, e.clientY]; } });
    for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, () => { at = null; });
    cv.addEventListener("keydown", e => { const k = { ArrowLeft: [0.15, 0], ArrowRight: [-0.15, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key]; if (k) { e.preventDefault(); turn(...k); } });
    redraw.add(draw); new ResizeObserver(draw).observe(el);
    return { set(fn, floor) {
      floor = floor || 25; const raw = []; let mx = 1e-12;
      for (let i = 0; i <= NT; i++) for (let j = 0; j <= NP; j++) { const v = fn(i * Math.PI / NT, j * 2 * Math.PI / NP); raw.push(v); mx = Math.max(mx, v); }
      M = { p: [], v: [], peak: mx, floor };
      raw.forEach((v, n) => {
        const r = Math.max(0, 1 + 10 * Math.log10(Math.max(v / mx, 1e-9)) / floor), t = Math.floor(n / (NP + 1)) * Math.PI / NT, p = (n % (NP + 1)) * 2 * Math.PI / NP;
        M.v.push(r); M.p.push([r * Math.sin(t) * Math.cos(p), r * Math.sin(t) * Math.sin(p), r * Math.cos(t)]);
      });
      draw();
    } };
  }

  /* smith(el, onDrag(gamma)).set({z0, adm, vswr, paths:[{pts:[[re,im]], c, dash, w}], marks:[{g:[re,im], c, label}]}) */
  function smith(el, onDrag) {
    el.classList.add("fig");
    const svg = s("svg", { viewBox: "-1.17 -1.12 2.34 2.24", role: "img", "aria-label": "Smith chart" });
    svg.style.cssText = "max-width:620px;margin:0 auto" + (onDrag ? ";touch-action:none;cursor:crosshair" : ""); el.append(svg);
    const tx = (x, y, t, c, a) => { const e = s("text", { x, y, "font-size": 0.042, fill: c, "text-anchor": a || "middle" }); e.textContent = t; return e; };
    function grid(sign, c, op) { // sign 1: impedance, -1: admittance
      const G = s("g", { fill: "none", stroke: c, "stroke-width": 0.0045, opacity: op });
      const arc = (f, a, b, n) => { let d = ""; for (let i = 0; i <= n; i++) { const [r, x] = f(a + (b - a) * i / n), q = (r + 1) ** 2 + x * x; d += (i ? "L" : "M") + ((r * r - 1 + x * x) / q * sign).toFixed(4) + " " + (-2 * x / q * sign).toFixed(4); } G.append(s("path", { d })); };
      for (const [r, m] of [[0.2, 5], [0.5, 5], [1, 10], [2, 10], [5, 50]]) arc(t => [r, Math.tan(t)], -Math.atan(m), Math.atan(m), 90);
      for (const [x, m] of [[0.2, 2], [0.5, 5], [1, 5], [2, 10], [5, 50]]) for (const q of [1, -1]) arc(t => [Math.tan(t), q * x], 0, Math.atan(m), 60);
      return G;
    }
    if (onDrag) {
      const pt = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()), r = Math.hypot(p.x, p.y), k = r > 0.97 ? 0.97 / r : 1; return [p.x * k, -p.y * k]; };
      let on = false;
      svg.addEventListener("pointerdown", e => { on = true; svg.setPointerCapture(e.pointerId); onDrag(pt(e)); });
      svg.addEventListener("pointermove", e => { if (on) onDrag(pt(e)); });
      for (const n of ["pointerup", "pointercancel"]) svg.addEventListener(n, () => { on = false; });
    }
    return { set(o) {
      svg.replaceChildren(s("circle", { r: 1, fill: "var(--field)", stroke: "var(--axis)", "stroke-width": 0.008 }), s("line", { x1: -1, x2: 1, y1: 0, y2: 0, stroke: "var(--axis)", "stroke-width": 0.005 }));
      if (o.adm) svg.append(grid(-1, "var(--s2)", 0.4));
      svg.append(grid(1, "var(--muted)", 0.33));
      for (const r of [0.2, 0.5, 1, 2, 5]) svg.append(tx((r - 1) / (r + 1) + 0.012, -0.014, sig(r * o.z0, 3), "var(--faint)", "start"));
      for (const x of [0.2, 0.5, 1, 2, 5]) { const a = Math.atan2(2 * x, x * x - 1), u = Math.cos(a) * 1.08, v = Math.sin(a) * 1.07; svg.append(tx(u, -v + 0.014, "+j" + sig(x * o.z0, 3), "var(--faint)"), tx(u, v + 0.014, "−j" + sig(x * o.z0, 3), "var(--faint)")); }
      if (o.vswr) svg.append(s("circle", { r: (o.vswr - 1) / (o.vswr + 1), fill: "var(--ok)", "fill-opacity": 0.07, stroke: "var(--ok)", "stroke-width": 0.006, "stroke-dasharray": ".025 .02" }));
      for (const p of o.paths || []) svg.append(s("path", { d: p.pts.map((q, i) => (i ? "L" : "M") + q[0].toFixed(4) + " " + (-q[1]).toFixed(4)).join(""), fill: "none", stroke: col(p.c), "stroke-width": p.w || 0.016, "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": p.dash }));
      for (const m of o.marks || []) {
        svg.append(s("circle", { cx: m.g[0], cy: -m.g[1], r: 0.03, fill: m.c ? col(m.c) : "var(--fg)", stroke: "var(--field)", "stroke-width": 0.011 }));
        if (!m.label) continue;
        const right = m.g[0] < 0.55, t = tx(m.g[0] + (right ? 0.05 : -0.05), -m.g[1] + (m.dy || -0.04), m.label, "var(--fg)", right ? "start" : "end");
        for (const [k, v] of Object.entries({ "font-weight": 600, stroke: "var(--field)", "stroke-width": 0.016, "paint-order": "stroke" })) t.setAttribute(k, v);
        svg.append(t);
      }
    } };
  }

  /* ladder(el, parts, source label, load label)
     part: {pos: series|shunt, kind: L|C|Ls (L and C in series)|Lp (in parallel)|line|open|short, label: [lines]} */
  function ladder(el, parts, src, load) {
    const P = 92, W = 124 + parts.length * P, y = 52, bot = y + 96, A = "var(--s1)", B = "var(--s2)", Q = "var(--s3)";
    const svg = s("svg", { viewBox: `0 0 ${W} 196`, role: "img", "aria-label": "Circuit from source to load: " + [src, ...parts.map(p => p.pos + " " + p.label.join(" ")), load].join(", ") });
    svg.style.cssText = `display:block;margin:0 auto;width:100%;max-width:${W * 1.15}px;min-width:${W * 0.72}px`;
    const st = { fill: "none", stroke: "var(--fg)", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round" };
    const p = (d, c) => svg.append(s("path", { ...st, d, stroke: c || st.stroke })), box = (x, yy, w, hh, c, r) => svg.append(s("rect", { ...st, x, y: yy, width: w, height: hh, rx: r, stroke: c }));
    const T = (x, yy, t, c) => { const e = s("text", { x, y: yy, "text-anchor": "middle", "font-size": 12, fill: c || "var(--fg)" }); e.textContent = t; svg.append(e); };
    const gnd = x => p(`M${x - 9} ${bot}h18M${x - 5.5} ${bot + 4.5}h11M${x - 2} ${bot + 9}h4`);
    const coil = (x, yy) => p(`M${x} ${yy}` + "a5.5 6 0 0 1 11 0".repeat(4), B), cap = (x, yy) => p(`M${x} ${yy - 11}v22M${x + 7} ${yy - 11}v22`, A);
    const vcoil = (x, yy) => p(`M${x} ${yy}` + "a6 5 0 0 1 0 10".repeat(4), B), vcap = (x, yy) => p(`M${x - 11} ${yy}h22M${x - 11} ${yy + 7}h22`, A);
    const term = (x, t) => { p(`M${x} ${y}v24M${x} ${y + 68}V${bot}`); box(x - 8, y + 24, 16, 44, "var(--fg)", 3); gnd(x); T(x, bot + 27, t, "var(--muted)"); };
    term(34, src); p(`M34 ${y}H62`);
    let x = 62;
    for (const e of parts) {
      const m = x + P / 2;
      if (e.pos === "series") {
        if (e.kind === "line") { box(x + 10, y - 6, P - 20, 12, Q, 6); p(`M${x} ${y}h10M${x + P - 10} ${y}h10`); }
        else if (e.kind === "L") { coil(m - 22, y); p(`M${x} ${y}H${m - 22}M${m + 22} ${y}H${x + P}`); }
        else if (e.kind === "C") { cap(m - 3.5, y); p(`M${x} ${y}H${m - 3.5}M${m + 3.5} ${y}H${x + P}`); }
        else if (e.kind === "Ls") { coil(m - 34, y); cap(m + 24, y); p(`M${x} ${y}H${m - 34}M${m + 10} ${y}h14M${m + 31} ${y}H${x + P}`); }
        else { coil(m - 22, y - 8); cap(m - 3.5, y + 16); p(`M${x} ${y}h14V${y - 8}H${m - 22}M${m + 22} ${y - 8}H${x + P - 14}V${y + 16}H${m + 3.5}M${x + 14} ${y}V${y + 16}H${m - 3.5}M${x + P - 14} ${y}h14`); }
        e.label.forEach((t, i) => T(m, y - 34 + (2 - e.label.length) * 14 + i * 14, t));
      } else {
        p(`M${x} ${y}H${x + P}`); svg.append(s("circle", { cx: m, cy: y, r: 3, fill: "var(--fg)" }));
        if (e.kind === "open" || e.kind === "short") { p(`M${m} ${y}v12`); box(m - 6, y + 12, 12, 62, Q, 6); if (e.kind === "short") { p(`M${m} ${y + 74}V${bot}`); gnd(m); } }
        else {
          if (e.kind === "L") { vcoil(m, y + 26); p(`M${m} ${y}v26M${m} ${y + 66}V${bot}`); }
          else if (e.kind === "C") { vcap(m, y + 42); p(`M${m} ${y}v42M${m} ${y + 49}V${bot}`); }
          else if (e.kind === "Ls") { vcoil(m, y + 14); vcap(m, y + 70); p(`M${m} ${y}v14M${m} ${y + 54}v16M${m} ${y + 77}V${bot}`); }
          else { vcoil(m - 16, y + 24); vcap(m + 16, y + 40); p(`M${m} ${y}v14M${m - 16} ${y + 24}v-10h32v26M${m - 16} ${y + 64}v14h32v-31M${m} ${y + 78}V${bot}`); }
          gnd(m);
        }
        e.label.forEach((t, i) => T(m, bot + 27 + i * 14, t));
      }
      x += P;
    }
    p(`M${x} ${y}h28`); term(x + 28, load);
    el.replaceChildren(h("div", { class: "scroll" }, svg));
  }

  g.Charts = { chart, polar, pattern3d, smith, ladder, ticks };
})(globalThis);
