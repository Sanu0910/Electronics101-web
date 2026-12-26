/* Phased array designer */
(function () {
  "use strict";
  const { $, h, s, css, form, toolbar, big, rows, msg, asText, sig, eng, save, setQuery, redraw } = UI, A = E101Arr, RAD = Math.PI / 180, C0 = 299792458, MAX = 256;
  const is = (...k) => q => k.includes(q.kind), planar = is("planar"), line = is("linear", "planar"), free = q => !line(q), filled = is("rings", "hex", "spiral");
  const turn = p => ((p % 360) + 360) % 360, hue = p => `hsl(${turn(p).toFixed(0)} 72% 56%)`, dB = v => 20 * Math.log10(Math.max(Math.abs(v), 1e-6));
  const fields = [
    { id: "kind", type: "select", label: "Array shape", val: "linear", opts: [["linear", "Linear"], ["planar", "Planar, rectangular"], ["ring", "Circular ring"], ["rings", "Concentric rings"], ["hex", "Hexagonal"], ["spiral", "Sunflower spiral"], ["custom", "Custom: your own positions"]] },
    { id: "nx", label: "Elements along x", val: 8, min: 1, max: 64, int: true, slider: [2, 32], show: line },
    { id: "ny", label: "Elements along y", val: 8, min: 1, max: 64, int: true, slider: [2, 32], show: planar },
    { id: "n", label: "Elements", val: 16, min: 3, max: 120, int: true, slider: [3, 100], show: is("ring", "spiral") },
    { id: "m", label: "Rings around the centre element", val: 3, min: 1, max: 8, int: true, slider: [1, 8], show: is("rings", "hex") },
    { id: "dx", label: "Element spacing", unit: "wavelengths", val: 0.5, min: 0.1, max: 3, slider: [0.3, 1.5], chips: [["0.5 λ", 0.5], ["0.7 λ", 0.7], ["1 λ", 1]], show: q => q.kind !== "custom" },
    { id: "th", label: "Beam angle from broadside", unit: "°", val: 20, min: -80, max: 80, slider: [-60, 60] },
    { id: "ph", label: "Beam plane φ", unit: "°", val: 0, min: 0, max: 180, slider: [0, 180], show: q => q.kind !== "linear" },
    { id: "taper", type: "select", label: "Amplitude taper", val: "uniform", opts: [["uniform", "Uniform: narrowest beam"], ["taylor", "Taylor: low sidelobes"], ["cheb", "Chebyshev: equal sidelobes"], ["cosine", "Cosine on a pedestal"]], show: line },
    { id: "sll", label: "Sidelobe level that you want", unit: "dB down", val: 25, min: 14, max: 60, slider: [15, 50], show: q => line(q) && (q.taper === "taylor" || q.taper === "cheb") },
    { id: "tf", type: "select", label: "Amplitude taper", val: "uniform", opts: [["uniform", "Uniform"], ["radial", "Strong centre, weak edge"]], show: filled },
    { id: "edge", label: "Amplitude at the edge", unit: "dB down", val: 10, min: 1, max: 40, slider: [1, 25], show: q => filled(q) && q.tf === "radial" },
    { id: "elem", type: "select", label: "Element pattern", val: "patch", opts: [["iso", "Equal in all directions"], ["cos", "cos θ (ideal array element)"], ["patch", "Patch, cos^1.5 θ"]] },
    { id: "f", label: "Frequency", unit: "GHz", val: 28, min: 0.001, max: 1000, chips: [["3.5", 3.5], ["10", 10], ["28", 28], ["77", 77]] },
    { id: "bits", type: "select", label: "Phase shifters", val: 0, opts: [[0, "Ideal"], [2, "2 bits, 90° steps"], [3, "3 bits, 45° steps"], [4, "4 bits, 22.5° steps"], [5, "5 bits, 11.25° steps"], [6, "6 bits, 5.6° steps"]], more: true },
    { id: "off", label: "Frequency offset", unit: "%", val: 0, min: -30, max: 30, slider: [-20, 20], help: "The phase stays the same and the frequency changes. The beam then moves (beam squint).", more: true }
  ];

  /* custom shape: one element in each line */
  const list = o => o.map(e => e.map(v => +v.toFixed(3)).join(", ")).join("\n"), seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const SHAPES = {
    Cross: [...seq(9, i => [(i - 4) / 2, 0]), ...seq(9, i => [0, (i - 4) / 2]).filter(e => e[1])],
    "L shape": [...seq(8, i => [i / 2 - 1.75, -1.75]), ...seq(7, i => [-1.75, i / 2 - 1.25])],
    Triangle: seq(6, j => seq(6 - j, i => [(i - (5 - j) / 2) / 2, (j - 5 / 3) * Math.sqrt(3) / 4])).flat(),
    "Four panels": seq(16, i => [(i & 1 ? 0.5 : 0) + (i & 4 ? 0.75 : -1.25), (i & 2 ? 0.5 : 0) + (i & 8 ? 0.75 : -1.25)])
  };
  const ta = $("#cx"), FIRST = list(SHAPES.Cross), given = new URLSearchParams(location.search).get("xy");
  ta.value = given ? given.replace(/\*/g, "\n").replace(/_/g, ", ") : FIRST;
  let own = A.parse(ta.value, MAX); if (own.error) { ta.value = FIRST; own = A.parse(FIRST, MAX); }
  function edit(text) { if (text != null) ta.value = text; const r = A.parse(ta.value, MAX), e = $("#cx-err"); e.textContent = r.error || ""; e.hidden = !r.error; ta.setAttribute("aria-invalid", String(!!r.error)); if (!r.error) { own = r; if (!run) update(); } }
  ta.addEventListener("input", () => edit());
  $("#cx-shapes").append(...Object.entries(SHAPES).map(([k, o]) => h("button", { type: "button", text: k, onclick: () => edit(list(o)) })));

  let run = 0, U = null;
  const fm = form($("#inputs"), fields, () => { if (!run) update(); }), c1 = Charts.chart($("#c-cut")), po = Charts.polar($("#polar")), p3 = Charts.pattern3d($("#p3d"), [90, 120]);
  /* the custom box goes directly below the shape selection */
  $("#f-kind").closest(".f").after($("#custom"));

  /* ---- moving wave: sum of the waves of all elements in the beam plane ---- */
  const wave = (() => {
    const box = $("#wave"), cv = h("canvas", { role: "img", "aria-label": "Moving picture of the waves that leave the array and make the beam" }), off = document.createElement("canvas"), btn = $("#wave-b");
    box.append(cv); let D = null, on = !matchMedia("(prefers-reduced-motion: reduce)").matches, seen = false, id = 0, last = 0, t = 0;
    function set(els, ph, r, beam, elem, fast) {
      const c = Math.cos(ph * RAD), q = Math.sin(ph * RAD), S = els.map(e => (e.x * c + e.y * q) * r), lo = Math.min(...S), hi = Math.max(...S), H = Math.max(4, (hi - lo) * 0.85 + 1.5), step = Math.max(0.02, (hi - lo) / 400), bin = new Map();
      els.forEach((e, i) => { const k = Math.round((S[i] - (lo + hi) / 2) / step), b = bin.get(k) || [k * step, 0, 0]; b[1] += e.w * Math.cos(e.ph * RAD); b[2] += e.w * Math.sin(e.ph * RAD); bin.set(k, b); });
      const src = [...bin.values()], nx = fast ? 140 : 280, nz = nx / 2, re = new Float32Array(nx * nz), im = new Float32Array(nx * nz), pw = elem === "patch" ? 0.75 : elem === "cos" ? 0.5 : 0; let mx = 0;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const x = ((i + 0.5) / nx * 2 - 1) * H, z = (1 - (j + 0.5) / nz) * H; let a = 0, b = 0;
        for (const [sx, wr, wi] of src) { const R = Math.hypot(x - sx, z), g = (pw ? Math.pow(z / R, pw) : 1) / Math.sqrt(R + 0.3), p = 2 * Math.PI * R, C = Math.cos(p) * g, Q = Math.sin(p) * g; a += wr * C + wi * Q; b += wi * C - wr * Q; }
        re[j * nx + i] = a; im[j * nx + i] = b; if (z > H * 0.35) mx = Math.max(mx, a * a + b * b);
      }
      D = { re, im, nx, nz, k: 1 / Math.sqrt(mx || 1), H, src, beam }; off.width = nx; off.height = nz; draw();
    }
    const rgb = v => { const x = css(v).replace("#", ""), y = x.length === 3 ? [...x].map(q => q + q).join("") : x; return [0, 2, 4].map(i => parseInt(y.slice(i, i + 2), 16)); };
    function draw() {
      if (!D || !box.clientWidth) return;
      const W = box.clientWidth, hh = W / 2, dpr = Math.min(devicePixelRatio || 1, 2), c = cv.getContext("2d"), o = off.getContext("2d"), img = o.createImageData(D.nx, D.nz), P = rgb("--s1"), N = rgb("--s2"), ct = Math.cos(t) * D.k, st = Math.sin(t) * D.k;
      for (let i = 0; i < D.re.length; i++) { const v = D.re[i] * ct - D.im[i] * st, q = v > 0 ? P : N, n = i * 4; img.data[n] = q[0]; img.data[n + 1] = q[1]; img.data[n + 2] = q[2]; img.data[n + 3] = 255 * Math.min(1, Math.abs(v)); }
      o.putImageData(img, 0, 0);
      if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round((hh + 14) * dpr); cv.style.height = hh + 14 + "px"; }
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, hh + 14); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(off, 0, 0, W, hh);
      const L = hh * 0.93, bx = W / 2 + L * Math.sin(D.beam * RAD), by = hh - L * Math.cos(D.beam * RAD); c.strokeStyle = c.fillStyle = css("--fg"); c.lineWidth = 1.5; c.setLineDash([6, 5]); c.beginPath(); c.moveTo(W / 2, hh); c.lineTo(bx, by); c.stroke(); c.setLineDash([]);
      c.save(); c.translate(bx, by); c.rotate(D.beam * RAD); c.beginPath(); c.moveTo(0, -4); c.lineTo(5, 7); c.lineTo(-5, 7); c.fill(); c.restore();
      const rad = Math.max(1.5, Math.min(5, W / D.src.length / 5)); for (const [x] of D.src) { c.beginPath(); c.arc(W / 2 + x / D.H * W / 2, hh + 6, rad, 0, 7); c.fill(); }
    }
    function tick(n) { id = 0; if (!on || !seen || document.hidden) return; if (n - last > 33) { t += Math.min(n - last, 100) * 0.0045; last = n; draw(); } id = requestAnimationFrame(tick); }
    const go = () => { btn.textContent = on ? "Pause" : "Play"; if (!id) id = requestAnimationFrame(tick); };
    btn.addEventListener("click", () => { on = !on; go(); });
    document.addEventListener("visibilitychange", go); new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; go(); }).observe(box);
    redraw.add(draw); new ResizeObserver(draw).observe(box); go();
    return { set };
  })();

  /* ---- map of the element positions; in the custom shape, a click adds or removes an element ---- */
  const SN = 0.25; let span = 1;
  function shape(els, custom, gap) {
    const R = Math.max(custom ? 2 : 0.3, ...els.map(e => Math.max(Math.abs(e.x), Math.abs(e.y)))) + (custom ? 0.75 : Math.min(gap, 1) * 0.6), rad = Math.min(0.44 * gap, R / 9), g = [];
    span = R;
    const N = Math.floor(R / 0.5), stepN = Math.ceil(N / 12);
    for (let i = -N; i <= N; i++) if (i % stepN === 0) g.push(s("path", { d: `M${i / 2} ${-R}V${R}M${-R} ${i / 2}H${R}`, stroke: i ? "var(--grid)" : "var(--axis)", "stroke-width": R / 250 }));
    for (const [i, e] of els.entries()) {
      const r = rad * (0.4 + 0.6 * e.w), a = e.ph * RAD;
      g.push(s("g", {}, s("circle", { cx: e.x, cy: -e.y, r, fill: hue(e.ph), "fill-opacity": e.w > 0 ? 1 : 0.25 }), s("path", { d: `M${e.x} ${-e.y}l${r * 0.8 * Math.sin(a)} ${-r * 0.8 * Math.cos(a)}`, stroke: "#070b14", "stroke-width": r / 6, "stroke-linecap": "round" }), s("title", {}, `Element ${i + 1}: x ${sig(e.x, 3)} λ, y ${sig(e.y, 3)} λ, amplitude ${e.w.toFixed(3)} (${dB(e.w).toFixed(1)} dB), phase ${turn(e.ph).toFixed(1)}°`)));
    }
    $("#shape").replaceChildren(s("svg", { viewBox: `${-R} ${-R} ${2 * R} ${2 * R}`, role: "img", "aria-label": `Positions of ${els.length} elements`, style: "display:block;width:100%;max-width:520px;margin:0 auto;" + (custom ? "cursor:crosshair" : "") }, ...g));
  }
  $("#shape").addEventListener("click", ev => {
    if (!U || U.q.kind !== "custom" || run) return;
    const b = $("#shape svg").getBoundingClientRect(), x = ((ev.clientX - b.left) / b.width * 2 - 1) * span, y = -((ev.clientY - b.top) / b.height * 2 - 1) * span;
    const all = own.xy.map((e, i) => [...e, own.w[i], own.add[i]]), hit = all.map(e => Math.hypot(e[0] - x, e[1] - y)), k = hit.indexOf(Math.min(...hit));
    if (hit[k] < span * 0.05) { if (all.length < 2) return; all.splice(k, 1); }
    else { const p = [Math.round(x / SN) * SN, Math.round(y / SN) * SN]; if (all.length >= MAX || all.some(e => Math.hypot(e[0] - p[0], e[1] - p[1]) < 0.05)) return; all.push([...p, 1, 0]); }
    edit(list(all.map(e => e[3] ? e : e[2] === 1 ? e.slice(0, 2) : e.slice(0, 3))));
  });
  $("#own").addEventListener("click", () => { // continue with the present shape as a custom list; the beam steering stays in the form
    edit(list(U.els.map(e => { const o = [e.x, e.y]; if (e.w < 0) o.push(-e.w, 180); else if (Math.abs(e.w - 1) > 5e-4) o.push(e.w); return o; }))); fm.set({ kind: "custom" }); ta.scrollIntoView({ block: "center", behavior: "smooth" });
  });

  function update(fast) {
    const q = fm.st, F = free(q), ny = planar(q) ? q.ny : 1, ph = q.kind === "linear" ? 0 : q.ph, r = 1 + q.off / 100, custom = q.kind === "custom"; let a, els, gap = q.dx, size;
    if (F) {
      const xy = custom ? own.xy : A.layout(q.kind, q.n, q.m, q.dx), w = custom ? own.w : filled(q) && q.tf === "radial" ? A.radial(xy, q.edge) : xy.map(() => 1);
      a = A.free({ xy, w, add: custom ? own.add : null, th: q.th, ph, bits: q.bits, elem: q.elem, r });
      els = xy.map((e, i) => ({ x: e[0], y: e[1], w: w[i], ph: a.pz[i] })); if (custom) gap = xy.length > 1 ? A.nearest(xy) : 0.5; else if (q.kind === "rings") gap = A.nearest(xy); size = a.size + gap;
    } else {
      a = A.array({ nx: q.nx, ny, dx: q.dx, dy: q.dx, th: q.th, ph, taper: q.taper, sll: q.sll, bits: q.bits, elem: q.elem, r });
      els = a.wy.flatMap((v, j) => a.wx.map((w, i) => ({ x: (i - (q.nx - 1) / 2) * q.dx, y: (j - (ny - 1) / 2) * q.dx, w: w * v, ph: a.px[i] + (ny > 1 ? a.py[j] : 0) }))); size = Math.hypot(q.nx, ny > 1 ? ny : 0) * q.dx;
    }
    const n = F ? size : Math.max(q.nx, ny) * q.dx, cut = A.cut(a, ph, n > 12 ? 0.05 : 0.1), near = Math.asin(Math.max(-1, Math.min(1, Math.sin(q.th * RAD) / r))) / RAD, m = A.measure(cut, near), N = els.length, lam = C0 / (q.f * 1e9), sn = Math.abs(Math.sin(q.th * RAD));
    U = { q, els };
    const sm = A.maxScan(q.dx), target = line(q) && (q.taper === "taylor" || q.taper === "cheb");
    const W = els.map(e => e.w), te = W.reduce((x, y) => x + y, 0) ** 2 / (N * W.reduce((x, y) => x + y * y, 0));
    wave.set(els, ph, r, near, q.elem, fast);
    big($("#big"), [["Directivity", sig(m.peak, 3), "dBi", "without element and feed loss"], ["Beamwidth", isFinite(m.bw) ? sig(m.bw, 3) : "–", isFinite(m.bw) ? "°" : "", isFinite(m.bw) ? "between the −3 dB points" : "wider than the cut"], ["Highest sidelobe", isFinite(m.sll) ? sig(m.sll, 3) : "None", isFinite(m.sll) ? "dB" : "", isFinite(m.sll) ? `at ${sig(m.sllAt, 3)}°${F ? ", in the beam plane" : ""}` : ""],
      F ? ["Elements", String(N), "", `${sig(size, 3)} λ wide`] : ["Phase step along x", sig(((-360 * q.dx * a.u0 % 360) + 540) % 360 - 180, 4), "°", "from element to element"]]);
    const top = Math.ceil((m.peak + 2) / 5) * 5;
    c1.set({ height: 340, x: { label: "Angle from broadside (degrees)", min: -90, max: 90, tip: v => sig(v, 3) + "°" }, y: { label: "Gain (dBi)", min: top - 50, max: top, tip: v => sig(v, 3) + " dBi" }, series: [{ name: "Array", x: cut.x, y: cut.y, c: 1 }], h: target ? [{ y: m.peak - q.sll, label: "Sidelobe target" }] : [], v: [{ x: near, label: q.off ? "Beam at this frequency" : "Beam" }] });
    po.set({ floor: 30, series: [{ name: "Array", fn: d => { const x = d > 180 ? d - 360 : d; return q.elem !== "iso" && Math.abs(x) > 90 ? 0 : a.gain(Math.abs(x) * RAD, (x < 0 ? 180 + ph : ph) * RAD); } }] });
    if (!fast || N <= (F ? 64 : 256)) p3.set((t, f) => a.gain(t, f), 25);
    if (F) shape(els, custom, gap);
    if (fast) return;
    /* messages */
    const drift = Math.abs(m.at - near) > 3, moved = `The strongest direction is ${sig(m.at, 3)}°, not ${sig(q.th, 3)}°. The element pattern pulls a wide beam to broadside.`; let other = null;
    if (F) {
      const mx = els.reduce((x, e) => x + e.x, 0) / N, my = els.reduce((x, e) => x + e.y, 0) / N, xx = els.reduce((x, e) => x + (e.x - mx) ** 2, 0), yy = els.reduce((x, e) => x + (e.y - my) ** 2, 0), xy = els.reduce((x, e) => x + (e.x - mx) * (e.y - my), 0), flat = xx * yy - xy * xy < 1e-6 * (xx + yy) ** 2;
      other = N > 1 && !flat ? A.otherLobe(a) : null; if (other) other.db = Math.round(other.db * 10) / 10 || 0; const bad = other && other.db > -3;
      msg($("#status"), bad || drift || flat ? "warn" : "ok", bad ? `Another strong lobe is at θ ${sig(other.th, 3)}°, φ ${sig(other.ph, 3)}°. Its level is ${sig(Math.min(other.db, 0), 2)} dB from the main beam, before the element pattern. ${q.kind === "hex" ? `Decrease the spacing to ${sig(2 / Math.sqrt(3) / (1 + sn), 3)} λ or less.` : custom ? "Put the elements nearer to each other, or add elements." : "Decrease the spacing."}` : drift ? moved : flat ? "All elements are on one line. The beam is wide in the other plane, and the tool does not check that plane for more lobes." : `No grating lobe in any direction.${other ? ` The strongest other lobe is ${sig(other.db, 3)} dB, before the element pattern.` : ""}`);
    } else {
      const gl = [...new Set(ny > 1 && ph % 90 ? [...A.grating(q.dx, a.u0), ...A.grating(q.dx, a.v0)].length ? ["other plane"] : [] : A.grating(q.dx, Math.sin(q.th * RAD)))], real = gl.filter(g => g === "other plane" || Math.abs(g) < 89.9), lost = target && isFinite(m.sll) && m.sll > -q.sll + 3;
      msg($("#status"), real.length || drift || lost ? "warn" : "ok", real.length ? `Grating lobe: a second main beam ${real[0] === "other plane" ? "is in the visible space" : `is at ${real.map(g => sig(g, 3) + "°").join(" and ")}`}. Decrease the spacing to ${sig(1 / (1 + sn), 3)} λ or less.` : drift ? moved : lost ? `The sidelobe is higher than your ${sig(q.sll, 3)} dB target. ${q.bits ? "The phase steps are a possible cause. " : ""}The scan and the element pattern also change the sidelobes.` : `No grating lobe. With this spacing, you can scan to ${sm >= 89 ? "the horizon" : `±${sig(sm, 3)}°`} without one.`);
    }
    /* element map */
    $("#custom").hidden = !custom; $("#map").hidden = F; $("#shape").hidden = !F; $("#own").hidden = custom || N > MAX; $("#map-h").hidden = !custom;
    if (!F) {
      const box = $("#map"); box.style.gridTemplateColumns = `repeat(${q.nx},minmax(${q.nx > 16 ? 14 : 30}px,1fr))`;
      box.replaceChildren(...els.map((e, i) => h("div", { title: `Element ${i % q.nx + 1}${ny > 1 ? ", row " + (Math.floor(i / q.nx) + 1) : ""}: amplitude ${e.w.toFixed(3)} (${dB(e.w).toFixed(1)} dB), phase ${turn(e.ph).toFixed(1)}°`, style: `--a:${Math.abs(e.w).toFixed(3)};--p:${turn(e.ph).toFixed(1)}deg;--s1:${hue(e.ph)}` }, h("i"))));
    }
    const single = !F && ny === 1, way = els.map(e => e.x * a.u0 + (single ? 0 : e.y * a.v0)), first = single ? way[0] : way.reduce((x, y) => Math.min(x, y));
    $("#tbl-h").textContent = F ? "Element table: number (x, y in λ)" : ny > 1 ? "Element table: number (column, row)" : "Element table along x";
    $("#tbl").replaceChildren(...els.map((e, i) => h("tr", {}, h("td", { text: F ? `${i + 1} (${sig(e.x, 3)}, ${sig(e.y, 3)})` : ny > 1 ? `${i + 1} (${i % q.nx + 1}, ${Math.floor(i / q.nx) + 1})` : String(i + 1) }), h("td", { class: "n", text: e.w.toFixed(4) }), h("td", { class: "n", text: dB(e.w).toFixed(2) }), h("td", { class: "n", text: turn(e.ph).toFixed(1) + "°" }), h("td", { class: "n", text: eng((way[i] - first) * lam / C0, "s", 3).join(" ") }))));
    rows($("#rows"), [["Elements", String(N)], [F ? "Smallest element spacing" : "Element spacing", ...eng(gap * lam, "m", 4)], ["Array size", F ? eng(size * lam, "m", 3).join(" ") : ny > 1 ? `${eng(q.nx * q.dx * lam, "m", 3).join(" ")} × ${eng(ny * q.dx * lam, "m", 3).join(" ")}` : eng(q.nx * q.dx * lam, "m", 3).join(" ")], ["Taper efficiency", sig(te * 100, 3), "%"], ["Loss of the taper", te > 0.9999 ? "0" : sig(-10 * Math.log10(te), 2), "dB"],
      F ? other && ["Strongest other lobe, all directions", sig(other.db, 3), "dB"] : ["Largest scan with no grating lobe", sm >= 89 ? "±90" : sm < 0.01 ? "0" : "±" + sig(sm, 3), "°"], ["Beam squint for +1 % frequency", Math.abs(q.th) < 1e-9 ? "0" : sig(-Math.tan(q.th * RAD) * 0.01 / RAD, 2), "°"], ["Far field starts at", ...eng(2 * (size * lam) ** 2 / lam, "m", 3)]]);
    setQuery(p => { if (custom && ta.value.trim() !== FIRST) p.set("xy", list(own.xy.map((e, i) => own.add[i] ? [...e, own.w[i], own.add[i]] : own.w[i] === 1 ? e : [...e, own.w[i]])).replace(/, /g, "_").replace(/\n/g, "*")); else p.delete("xy"); });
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
  $("#x-w").addEventListener("click", () => save("array-weights.csv", ["element,x_wavelengths,y_wavelengths,amplitude,phase_deg", ...U.els.map((e, i) => `${i + 1},${e.x.toFixed(4)},${e.y.toFixed(4)},${e.w.toFixed(5)},${turn(e.ph).toFixed(2)}`)].join("\n"), "text/csv"));
  toolbar($("#bar"), { forms: () => [fm], reset: () => { ta.value = FIRST; edit(); fm.reset(); }, text: () => asText("Phased array, electronics101.online", $("#rows"), $("#big")) });
  update();
})();
