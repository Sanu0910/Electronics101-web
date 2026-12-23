import type { Tool } from "./types";

/**
 * The free design tools. The calculators themselves live in
 * /public/tools/<slug>/index.html; this file is only what the /tools page
 * says about them, so every claim here has to match what the tool does.
 */
export const tools: Tool[] = [
  {
    slug: "microstrip-designer",
    title: "Microstrip Line Calculator",
    summary:
      "Find the trace width for an impedance, or the impedance of a trace. The drawing is to scale and shows the computed electric field.",
    domains: ["RF", "PCB"],
    features: [
      "Trace width and impedance, with frequency dispersion",
      "Conductor, dielectric and roughness loss",
      "Worst-case impedance from board tolerances",
      "FR-4, Rogers, Arlon, Taconic, Isola and custom materials",
      "Millimetre or mil",
    ],
  },
  {
    slug: "signal-power-integrity",
    title: "Signal and Power Integrity Calculator",
    summary:
      "Examine a high-speed trace and its power supply before you build the board, from trace impedance to decoupling capacitors.",
    domains: ["PCB", "RF"],
    features: [
      "Single-ended and differential impedance, microstrip and stripline",
      "Reflections, termination and eye diagram",
      "Near-end and far-end crosstalk",
      "Target impedance and capacitor selection",
      "DC voltage drop, trace current and vias",
    ],
  },
  {
    slug: "smith-chart",
    title: "Smith Chart and Impedance Matching",
    summary:
      "Drag a load on the Smith chart and get a matching network with part values, a circuit and its bandwidth.",
    domains: ["RF"],
    features: [
      "Impedance and admittance grids",
      "VSWR, return loss and reflection coefficient",
      "L, Pi and T networks",
      "Open and shorted stub matching",
      "Reflection against frequency",
    ],
  },
  {
    slug: "filter-designer",
    title: "LC Filter Designer",
    summary:
      "Design a passive LC filter, then see the effect of standard part values and real inductor Q.",
    domains: ["RF"],
    features: [
      "Low-pass, high-pass, band-pass and band-stop",
      "Butterworth, Chebyshev and Bessel, order 1 to 10",
      "E12 and E24 part values",
      "Response, group delay and circuit drawing",
      "SPICE, Touchstone .s2p and CSV export",
    ],
  },
  {
    slug: "antenna-calculator",
    title: "Antenna Calculator",
    summary:
      "Get the dimensions, gain, impedance and radiation pattern for eight antenna types.",
    domains: ["Antenna"],
    features: [
      "Microstrip patch, dipole, monopole and Yagi-Uda",
      "Horn, slot, small loop and parabolic dish",
      "Dimension drawings",
      "Polar and 3D radiation patterns",
      "Reflection and bandwidth",
    ],
  },
];
