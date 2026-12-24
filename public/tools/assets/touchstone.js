/* Electronics 101: Touchstone files (.s1p to .s8p, versions 1 and 2), and the analysis of S-parameters. Needs rf.js. */
(function (g) {
  "use strict";
  const { add, mul, inv, div, abs, arg, solve } = g.E101RF, TP = 2 * Math.PI;
  const UNIT = { HZ: 1, KHZ: 1e3, MHZ: 1e6, GHZ: 1e9 };

  /* returns {name, n, z0, f: [Hz], s: [[ [re, im] per entry, row by row ]], notes}. Throws an Error with a clear message. */
  function parse(text, name) {
    const ext = /\.s(\d+)p$/i.exec(name || ""), notes = [];
    let n = ext ? +ext[1] : 0, unit = 1e9, fmt = "MA", z0 = 50, order21 = true, seen = false, v2 = false, on = true;
    const num = [], rows = [];
    for (const raw of text.replace(/^﻿/, "").split(/\r\n|\n|\r/)) {
      const line = raw.replace(/!.*/, "").trim();
      if (!line) continue;
      if (line[0] === "#") {
        if (seen) continue;
        seen = true;
        const t = line.slice(1).trim().toUpperCase().split(/\s+/);
        for (let i = 0; i < t.length; i++) {
          if (UNIT[t[i]]) unit = UNIT[t[i]];
          else if (["MA", "DB", "RI"].includes(t[i])) fmt = t[i];
          else if (t[i] === "R") { z0 = parseFloat(t[++i]); if (!(z0 > 0)) throw new Error("The reference impedance in the option line is not valid."); }
          else if (["Y", "Z", "H", "G"].includes(t[i])) throw new Error(`The file has ${t[i]}-parameters. This tool reads S-parameters only.`);
        }
        continue;
      }
      if (line[0] === "[") {
        const m = /^\[([^\]]+)\]\s*(.*)$/.exec(line), k = m ? m[1].toLowerCase() : "", a = m ? m[2].trim() : "";
        if (k === "version") { v2 = true; on = false; }
        else if (k === "number of ports") n = +a;
        else if (k === "two-port data order" || k === "two-port order") order21 = !a.startsWith("12");
        else if (k === "matrix format" && a.toLowerCase() !== "full") throw new Error("The file uses a half matrix. Export it again with the full matrix.");
        else if (k === "mixed-mode order") throw new Error("The file has mixed-mode data. Export single-ended S-parameters.");
        else if (k === "reference") {
          const r = a.split(/\s+/).map(Number).filter(x => x > 0);
          if (r.some(x => x !== r[0])) throw new Error("The ports have different reference impedances. Export the file with one impedance.");
          if (r.length) z0 = r[0];
        }
        else if (k === "network data") on = true;
        else if (k === "noise data" || k === "end") on = false;
        continue;
      }
      if (!on) continue;
      const v = line.split(/[\s,]+/).map(Number);
      if (v.some(x => !isFinite(x))) throw new Error(`A data line is not readable: “${line.slice(0, 40)}”.`);
      rows.push(v.length); for (const x of v) num.push(x);
    }
    if (!num.length) throw new Error("The file has no S-parameter data.");
    if (!n) {
      const k = Math.sqrt((rows[0] - 1) / 2);
      if (k === 1 || k === 2) n = k; else throw new Error("The number of ports is not known. Use a file name that ends in .s1p, .s2p and so on.");
    }
    if (n > 8) throw new Error("This tool reads files with up to 8 ports.");
    if (!seen && !v2) notes.push("The file has no option line. The tool uses GHz, magnitude and angle, and 50 Ω.");
    const len = 1 + 2 * n * n, f = [], s = [];
    for (let i = 0; i < num.length; i += len) {
      const fr = num[i] * unit;
      if (f.length && fr <= f[f.length - 1]) {
        if (n !== 2 || v2) throw new Error("The frequencies do not increase. Check the number of ports in the file name.");
        notes.push("The file also has noise data. The tool does not show it."); break;
      }
      if (i + len > num.length) { notes.push("The last frequency point is not complete. The tool does not use it."); break; }
      const m = [];
      for (let k = 0; k < n * n; k++) {
        const a = num[i + 1 + 2 * k], b = num[i + 2 + 2 * k], r = fmt === "DB" ? 10 ** (a / 20) : a, p = b * Math.PI / 180;
        m.push(fmt === "RI" ? [a, b] : [r * Math.cos(p), r * Math.sin(p)]);
      }
      if (n === 2 && order21) [m[1], m[2]] = [m[2], m[1]]; // the file order is 11 21 12 22
      f.push(fr); s.push(m);
    }
    if (f.length < 2) throw new Error("The file has less than two frequency points, or the number of ports is wrong.");
    return { name: name || "data", n, z0, f, s, notes };
  }
  function write(d) {
    const p = v => `${v[0].toFixed(8)} ${v[1].toFixed(8)}`;
    return ["! electronics101.online", `# HZ S RI R ${d.z0}`, ...d.f.map((f, k) => {
      const m = d.s[k], rows = [];
      if (d.n === 2) return `${f} ${p(m[0])} ${p(m[2])} ${p(m[1])} ${p(m[3])}`;
      for (let i = 0; i < d.n; i++) for (let j = 0; j < d.n; j += 4) rows.push((i || j ? "  " : f + " ") + m.slice(i * d.n + j, i * d.n + Math.min(j + 4, d.n)).map(p).join(" "));
      return rows.join("\n");
    })].join("\n") + "\n";
  }
  const col = (d, i, j) => d.s.map(m => m[(i - 1) * d.n + j - 1]);
  const db = v => 20 * Math.log10(Math.max(abs(v), 1e-10));

  /* all ports to a new real reference impedance: S' = (I - r S)^-1 (S - r I) */
  function renorm(d, z) {
    if (Math.abs(z / d.z0 - 1) < 1e-9) return d;
    const r = (z - d.z0) / (z + d.z0), n = d.n;
    const s = d.s.map(m => {
      const A = [], B = [];
      for (let i = 0; i < n; i++) {
        A.push([]); B.push([]);
        for (let j = 0; j < n; j++) { const v = m[i * n + j], e = i === j ? 1 : 0; A[i].push([e - r * v[0], -r * v[1]]); B[i].push([v[0] - r * e, v[1]]); }
      }
      return solve(A, B).flat();
    });
    return { ...d, z0: z, s };
  }
  function groupDelay(f, v) {
    return f.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(f.length - 1, i + 1); return -arg(div(v[b], v[a])) / (TP * (f[b] - f[a])); });
  }
  function phase(v) { let last = 0; return v.map((x, i) => { let p = arg(x); if (i) p -= TP * Math.round((p - last) / TP); last = p; return p * 180 / Math.PI; }); }
  /* value at one frequency: magnitude and phase between the two nearest points */
  function at(f, v, x) {
    if (x < f[0] || x > f[f.length - 1]) return null;
    let a = 0, b = f.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (f[m] <= x) a = m; else b = m; }
    const t = (x - f[a]) / (f[b] - f[a]), ra = abs(v[a]), rb = abs(v[b]);
    if (ra < 1e-9 || rb < 1e-9) return [v[a][0] + t * (v[b][0] - v[a][0]), v[a][1] + t * (v[b][1] - v[a][1])];
    const r = ra + t * (rb - ra), p = arg(v[a]) + t * arg(div(v[b], v[a])); return [r * Math.cos(p), r * Math.sin(p)];
  }
  /* the band around point i where y is at or below (or above) the limit */
  function band(f, y, i, limit, below) {
    const ok = v => below ? v <= limit : v >= limit;
    if (!ok(y[i])) return null;
    let a = i, b = i; while (a > 0 && ok(y[a - 1])) a--; while (b < f.length - 1 && ok(y[b + 1])) b++;
    const cut = (p, q) => f[p] + (f[q] - f[p]) * (limit - y[p]) / (y[q] - y[p]);
    return { lo: a ? cut(a - 1, a) : f[0], hi: b < f.length - 1 ? cut(b, b + 1) : f[f.length - 1], open: a === 0 || b === f.length - 1 };
  }
  /* largest singular value of S: a passive part gives 1 or less */
  function gainMax(m, n) {
    if (n === 1) return abs(m[0]);
    let x = Array.from({ length: n }, (_, i) => [1, 0.37 * i]), k = 0;
    for (let it = 0; it < 40; it++) {
      const y = [], z = [];
      for (let i = 0; i < n; i++) { let a = [0, 0]; for (let j = 0; j < n; j++) a = add(a, mul(m[i * n + j], x[j])); y.push(a); }
      for (let j = 0; j < n; j++) { let a = [0, 0]; for (let i = 0; i < n; i++) { const s = m[i * n + j]; a = add(a, mul([s[0], -s[1]], y[i])); } z.push(a); }
      k = Math.sqrt(z.reduce((s, v) => s + v[0] ** 2 + v[1] ** 2, 0)); if (k < 1e-15) return 0;
      x = z.map(v => [v[0] / k, v[1] / k]);
    }
    return Math.sqrt(k);
  }
  function checks(d) {
    let gain = 0, rec = 0; const st = Math.max(1, Math.floor(d.f.length / 400));
    for (let k = 0; k < d.f.length; k += st) {
      gain = Math.max(gain, gainMax(d.s[k], d.n));
      for (let i = 0; i < d.n; i++) for (let j = 0; j < i; j++) { const a = d.s[k][i * d.n + j], b = d.s[k][j * d.n + i]; rec = Math.max(rec, Math.hypot(a[0] - b[0], a[1] - b[1])); }
    }
    return { gain, rec };
  }
  function rollett(m) { // K factor of a two-port
    const p = mul(m[0], m[3]), q = mul(m[1], m[2]), D2 = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2, l = abs(m[1]) * abs(m[2]);
    return l < 1e-12 ? Infinity : (1 - abs(m[0]) ** 2 - abs(m[3]) ** 2 + D2) / (2 * l);
  }
  /* Low-pass time-domain reflectometry: the impedance that a step sees along the line. */
  function tdr(f, v, z0) {
    const fm = f[f.length - 1], step = (fm - f[0]) / (f.length - 1), N = Math.min(1000, Math.max(16, Math.round(fm / step))), df = fm / N;
    // the value at DC is real: continue the phase of the first points to 0 Hz
    const k = Math.min(4, f.length - 1), slope = arg(div(v[k], v[0])) / (f[k] - f[0]), p0 = arg(v[0]) - slope * f[0], dc = abs(v[0]) * (Math.cos(p0) >= 0 ? 1 : -1);
    const S = [], p1 = dc ? arg(div(v[0], [dc, 0])) : 0;
    for (let i = 1; i <= N; i++) {
      const x = Math.min(i * df, fm), w = 0.5 * (1 + Math.cos(Math.PI * i / N));
      const q = x < f[0] ? [dc * Math.cos(p1 * x / f[0]), dc * Math.sin(p1 * x / f[0])] : at(f, v, x);
      S.push([q[0] * w, q[1] * w]);
    }
    const dt = 1 / (8 * fm), t0 = -3 / fm, M = Math.min(4000, Math.floor(0.45 / df / dt)), t = [], rho = []; let sum = 0;
    for (let m = 0; m < M; m++) {
      const x = t0 + m * dt, c = Math.cos(TP * df * x), s = Math.sin(TP * df * x); let re = 1, im = 0, h = dc;
      for (let i = 0; i < N; i++) { const r = re * c - im * s; im = re * s + im * c; re = r; h += 2 * (S[i][0] * re - S[i][1] * im); }
      sum += h * df * dt; t.push(x); rho.push(sum);
    }
    return { t, rho, dc, z: rho.map(r => z0 * (1 + r) / Math.max(1 - r, 1e-3)), rise: 0.97 / fm, lowpass: f[0] <= 0.05 * fm };
  }
  /* two-port of lossy lines in series, [{z, len (m), ee, dbm (dB/m at 1 GHz)}]: used for the example data */
  function lines(list, fs, z0) {
    const k = (x, y) => [x[0] * y, x[1] * y];
    return { n: 2, z0, f: fs, notes: [], s: fs.map(f => {
      let A = [1, 0], B = [0, 0], C = [0, 0], D = [1, 0];
      for (const l of list) {
        const al = l.dbm / 8.686 * Math.sqrt(f / 1e9) * l.len, be = TP * f * Math.sqrt(l.ee) / 299792458 * l.len;
        const ch = [Math.cosh(al) * Math.cos(be), Math.sinh(al) * Math.sin(be)], sh = [Math.sinh(al) * Math.cos(be), Math.cosh(al) * Math.sin(be)], b = k(sh, l.z), c = k(sh, 1 / l.z);
        [A, B, C, D] = [add(mul(A, ch), mul(B, c)), add(mul(A, b), mul(B, ch)), add(mul(C, ch), mul(D, c)), add(mul(C, b), mul(D, ch))];
      }
      const b = k(B, 1 / z0), c = k(C, z0), den = inv(add(add(A, b), add(c, D)));
      return [mul(add(add(A, b), k(add(c, D), -1)), den), k(den, 2), k(den, 2), mul(add(add(k(A, -1), b), add(k(c, -1), D)), den)];
    }) };
  }
  g.E101TS = { parse, write, col, db, renorm, groupDelay, phase, at, band, checks, rollett, tdr, lines };
})(globalThis);
