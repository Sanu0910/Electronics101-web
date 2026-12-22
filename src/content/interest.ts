/**
 * Planned workshops that visitors can vote for on /workshops/interest.
 *
 * The ids must match WORKSHOP_TOPICS in the worker
 * (infrastructure/new-services/careers/src/options.js). A plan, not a promise:
 * do not add a date or a price here.
 */
export const plannedWorkshops = [
  { id: "rf-basics", title: "RF Basics and S-Parameters", detail: "Impedance, VSWR, 50 Ω lines, the Smith chart and reading S11 and S21" },
  { id: "patch-hfss", title: "Patch Antenna Design in HFSS", detail: "From a specification to a simulated patch: geometry, feed, mesh and pattern" },
  { id: "arrays", title: "Antenna Arrays and Beamforming", detail: "Array factor, beam steering, grating lobes and feed networks" },
  { id: "filter-amp", title: "RF Filter and Amplifier Design", detail: "Matching networks, microstrip filters, gain, stability and noise figure" },
  { id: "rf-pcb", title: "RF PCB Design and Signal Integrity", detail: "Stack-up, controlled impedance, grounding, via fences and layout checks" },
  { id: "ai-rf", title: "AI for RF Design", detail: "Python scripts drafted with AI, then checked against the physics" },
] as const;

export const interestLevels = [
  { value: "student", label: "Student" },
  { value: "researcher", label: "Researcher or PhD scholar" },
  { value: "professional", label: "Working professional" },
  { value: "other", label: "Other" },
];

export const interestTimes = [
  { value: "weekday", label: "Weekday evenings" },
  { value: "weekend", label: "Weekends" },
  { value: "any", label: "Both work for me" },
];
