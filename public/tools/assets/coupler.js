/* Electronics 101: Wilkinson divider, branch-line and rat-race couplers. Needs rf.js.
   Each network is a list of lines and resistors between nodes. The S-parameters come from the node equations. */
(function (g) {
  "use strict";
  const { mul, inv, solve } = g.E101RF;
  /* kdB = power of port 2 relative to port 3. Line lengths are in wavelengths at f0. */
  function design(type, z0, kdB) {
    const k = 10 ** (kdB / 10);
    if (type === "wilkinson") {
      const K = Math.sqrt(1 / k), z3 = z0 * Math.sqrt((1 + K * K) / K ** 3), z2 = K * K * z3, r = z0 * (K + 1 / K), eq = Math.abs(kdB) < 1e-6;
      const lines = [{ a: 0, b: eq ? 1 : 3, z: z2, len: 0.25, name: "Arm to port 2" }, { a: 0, b: eq ? 2 : 4, z: z3, len: 0.25, name: "Arm to port 3" }];
      if (!eq) lines.push({ a: 3, b: 1, z: z0 * Math.sqrt(K), len: 0.25, name: "Transformer to port 2" }, { a: 4, b: 2, z: z0 / Math.sqrt(K), len: 0.25, name: "Transformer to port 3" });
      return { type, eq, nodes: eq ? 3 : 5, ports: 3, lines, res: [{ a: eq ? 1 : 3, b: eq ? 2 : 4, r }] };
    }
    if (type === "branch") { // ports: 1 input, 2 through, 3 coupled, 4 isolated
      const s = z0 * Math.sqrt(k / (1 + k)), b = z0 * Math.sqrt(k);
      return { type, nodes: 4, ports: 4, res: [], lines: [{ a: 0, b: 1, z: s, len: 0.25, name: "Main line, top" }, { a: 3, b: 2, z: s, len: 0.25, name: "Main line, bottom" }, { a: 0, b: 3, z: b, len: 0.25, name: "Branch, left" }, { a: 1, b: 2, z: b, len: 0.25, name: "Branch, right" }] };
    }
    const y2 = Math.sqrt(k / (1 + k)), y3 = Math.sqrt(1 / (1 + k)); // ports: 1 sum, 2 and 3 outputs, 4 difference
    return { type: "ratrace", nodes: 4, ports: 4, res: [], lines: [{ a: 0, b: 1, z: z0 / y2, len: 0.25, name: "Port 1 to port 2" }, { a: 0, b: 2, z: z0 / y3, len: 0.25, name: "Port 1 to port 3" }, { a: 2, b: 3, z: z0 / y2, len: 0.25, name: "Port 3 to port 4" }, { a: 3, b: 1, z: z0 / y3, len: 0.75, name: "Port 4 to port 2" }] };
  }
  /* S-parameters for a wave into port p (0 = port 1). r = f/f0. A line can have loss in dB per wavelength at f0. */
  function sparam(net, z0, r, p) {
    const n = net.nodes, Y = Array.from({ length: n }, () => Array.from({ length: n }, () => [0, 0]));
    const put = (i, j, v, s) => { Y[i][j][0] += v[0] * s; Y[i][j][1] += v[1] * s; };
    for (const l of net.lines) {
      const be = 2 * Math.PI * l.len * r, al = (l.loss || 1e-7) * l.len * Math.sqrt(r) / 8.685889638;
      const cs = inv([Math.sinh(al) * Math.cos(be), Math.cosh(al) * Math.sin(be)]), ct = mul([Math.cosh(al) * Math.cos(be), Math.sinh(al) * Math.sin(be)], cs);
      put(l.a, l.a, ct, 1 / l.z); put(l.b, l.b, ct, 1 / l.z); put(l.a, l.b, cs, -1 / l.z); put(l.b, l.a, cs, -1 / l.z);
    }
    for (const q of net.res) { put(q.a, q.a, [1, 0], 1 / q.r); put(q.b, q.b, [1, 0], 1 / q.r); put(q.a, q.b, [1, 0], -1 / q.r); put(q.b, q.a, [1, 0], -1 / q.r); }
    for (let i = 0; i < net.ports; i++) put(i, i, [1, 0], 1 / z0);
    const v = solve(Y, Array.from({ length: n }, (_, i) => [[i === p ? 2 / z0 : 0, 0]])).map(x => x[0]);
    v[p][0] -= 1; return v.slice(0, net.ports);
  }
  g.E101Cpl = { design, sparam };
})(globalThis);
