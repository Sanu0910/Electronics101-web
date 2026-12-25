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
    slug: "via-calculator",
    title: "PCB Via Calculator",
    summary:
      "Get the current, inductance, impedance and stub resonance of a plated via, with a cross-section to scale.",
    domains: ["PCB"],
    features: [
      "Via impedance with nearby ground vias",
      "Stub resonance and back-drilling",
      "Current capacity and number of vias",
      "Resistance, voltage drop and thermal resistance",
    ],
  },
  {
    slug: "s-parameter-viewer",
    title: "S-Parameter Viewer",
    summary:
      "Open Touchstone files from HFSS, CST, ADS or a network analyser. The files stay on your device.",
    domains: ["RF", "PCB"],
    features: [
      ".s1p to .s8p files, up to three at the same time",
      "Magnitude, VSWR, phase, group delay and impedance",
      "Smith chart and markers",
      "Time-domain impedance (TDR)",
      "Passivity and stability checks",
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
    slug: "coupler-divider-calculator",
    title: "Power Divider and Coupler Calculator",
    summary:
      "Design a Wilkinson divider, branch-line coupler or rat-race coupler in microstrip, with a layout to scale.",
    domains: ["RF"],
    features: [
      "Equal and unequal outputs",
      "Line widths, lengths and resistor",
      "S-parameters with line loss",
      "Output balance and phase",
      "Touchstone and CSV export",
    ],
  },
  {
    slug: "rf-cascade-calculator",
    title: "RF Cascade Calculator",
    summary:
      "Build a receiver chain stage by stage, and see which stage adds the noise and which one limits the linearity.",
    domains: ["RF"],
    features: [
      "Total gain, noise figure, IP3 and P1dB",
      "Sensitivity and dynamic range",
      "Signal and noise level diagram",
      "Share of each stage",
    ],
  },
  {
    slug: "link-budget-calculator",
    title: "Link Budget and Radar Range Calculator",
    summary:
      "Find out if a radio link works, how far it goes, and how far a radar can see a target.",
    domains: ["RF", "Antenna"],
    features: [
      "Free space, two-ray and path loss exponent models",
      "Received power, margin and largest distance",
      "Radar range, resolution and unambiguous range",
      "Wi-Fi, LoRa, 5G, satellite and radar examples",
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
  {
    slug: "phased-array-calculator",
    title: "Phased Array Calculator",
    summary:
      "Steer the beam of a linear, planar, circular, hexagonal or custom array and see the waves add.",
    domains: ["Antenna"],
    features: [
      "Linear, planar, circular, hexagonal and spiral",
      "Custom element positions",
      "Phase and amplitude for each element",
      "Taylor, Chebyshev and cosine tapers",
      "Grating lobe check and scan limit",
      "Phase shifter bits and beam squint",
      "Polar and 3D patterns",
    ],
  },
];
