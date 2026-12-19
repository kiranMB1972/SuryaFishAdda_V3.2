// Feature: aquarium (V2.4) - REAL species colours. Owner (Dec 10 2026, third request): "all fishes have the same colour and look boring;
// make them colourful AND realistic, not cartoon". V2.3 gave every fish the same grey counter-shading; now each dish swims as a real,
// naturally coloured sea fish, and the small background fish are real reef fish (yellow tang, clownfish, blue tang ...).
// Colours are taken from the living animals: dark back, coloured flanks, pale belly (counter-shading), translucent coloured fins,
// and the species' own marks (grouper spots, karimeen bars and pearls, tuna's yellow stripe, clownfish bands).
// Pure data + one picker: no DOM. The dish keeps its species for ever (picked from its fixed hue sent by the Java aquarium service).

/** stops: back (0) .. belly (1), each [pos, hue, sat, light]. fin: [hue, sat, light]. hh: body depth multiplier. fork: tail fork 0 (round) .. 1 (deep). */
export const SPECIES = {
  // --- menu fish (big, near the glass) ---
  redSnapper:   { name: 'Red snapper', stops: [[0, 350, 60, 30], [0.3, 354, 66, 46], [0.6, 4, 64, 62], [0.85, 14, 50, 78], [1, 20, 34, 92]], fin: [354, 68, 52], hh: 1.0, fork: 0.55, marks: 'scaleEdge', mark: [0, 80, 82] },
  goldenTrevally: { name: 'Golden trevally', stops: [[0, 196, 38, 28], [0.28, 178, 28, 46], [0.52, 46, 78, 58], [0.8, 50, 72, 74], [1, 52, 45, 90]], fin: [46, 88, 52], hh: 1.18, fork: 0.95, marks: 'none' },
  parrotfish:   { name: 'Parrotfish', stops: [[0, 192, 72, 28], [0.3, 176, 66, 42], [0.55, 164, 58, 52], [0.8, 330, 50, 70], [1, 320, 34, 86]], fin: [205, 70, 52], hh: 1.05, fork: 0.3, marks: 'scaleEdge', mark: [330, 80, 72] },
  mahiMahi:     { name: 'Mahi-mahi', stops: [[0, 200, 72, 26], [0.25, 152, 58, 38], [0.5, 78, 66, 48], [0.75, 54, 84, 60], [1, 50, 88, 76]], fin: [205, 72, 44], hh: 1.0, fork: 1.0, marks: 'speckle', mark: [200, 85, 45] },
  coralGrouper: { name: 'Coral grouper', stops: [[0, 4, 72, 34], [0.3, 8, 80, 45], [0.6, 14, 82, 54], [0.85, 20, 72, 64], [1, 26, 58, 78]], fin: [6, 80, 46], hh: 1.05, fork: 0.1, marks: 'spots', mark: [196, 95, 70] },
  pearlSpot:    { name: 'Pearl spot (Karimeen)', stops: [[0, 150, 28, 20], [0.3, 140, 22, 33], [0.6, 110, 14, 50], [0.85, 80, 12, 68], [1, 60, 12, 84]], fin: [160, 26, 30], hh: 1.22, fork: 0.15, marks: 'pearls', mark: [180, 30, 92] },
  rohu:         { name: 'Rohu', stops: [[0, 214, 32, 28], [0.3, 210, 16, 52], [0.6, 0, 0, 74], [0.85, 8, 22, 84], [1, 0, 0, 94]], fin: [354, 58, 50], hh: 0.95, fork: 0.85, marks: 'scaleEdge', mark: [354, 70, 62] },
  // --- long and striped menu fish ---
  kingfish:     { name: 'Seer / kingfish', stops: [[0, 214, 58, 26], [0.28, 204, 42, 44], [0.55, 198, 16, 70], [0.8, 195, 8, 85], [1, 0, 0, 95]], fin: [212, 34, 40], hh: 1.0, fork: 1.0, marks: 'waves', mark: [214, 50, 32] },
  yellowfinTuna: { name: 'Yellowfin tuna', stops: [[0, 226, 62, 17], [0.3, 216, 46, 33], [0.55, 210, 14, 64], [0.8, 200, 8, 82], [1, 0, 0, 94]], fin: [50, 95, 52], hh: 1.05, fork: 1.0, marks: 'stripe', mark: [50, 95, 56] },
  indianMackerel: { name: 'Indian mackerel', stops: [[0, 172, 52, 22], [0.25, 160, 40, 36], [0.5, 46, 50, 62], [0.78, 50, 22, 82], [1, 48, 12, 94]], fin: [52, 70, 52], hh: 1.0, fork: 1.0, marks: 'dots', mark: [200, 60, 20] },
  // --- small reef fish in the background ---
  yellowTang:   { name: 'Yellow tang', stops: [[0, 50, 96, 46], [0.5, 54, 98, 55], [1, 56, 90, 70]], fin: [50, 96, 50], hh: 1.35, fork: 0.1, marks: 'none', reef: true },
  clownfish:    { name: 'Clownfish', stops: [[0, 22, 96, 44], [0.5, 26, 98, 52], [1, 30, 90, 64]], fin: [24, 96, 48], hh: 1.15, fork: 0.0, marks: 'bands', mark: [0, 0, 98], reef: true },
  blueTang:     { name: 'Blue tang', stops: [[0, 226, 86, 34], [0.5, 220, 88, 46], [1, 212, 70, 62]], fin: [226, 80, 36], hh: 1.3, fork: 0.15, marks: 'tang', mark: [50, 98, 54], reef: true },
  neonDamsel:   { name: 'Neon damsel', stops: [[0, 214, 92, 40], [0.5, 200, 94, 54], [1, 190, 80, 70]], fin: [210, 90, 50], hh: 1.05, fork: 0.6, marks: 'none', reef: true },
  royalGramma: { name: 'Royal gramma', stops: [[0, 290, 70, 40], [0.45, 292, 72, 46], [0.55, 48, 96, 54], [1, 50, 96, 60]], fin: [48, 96, 52], hh: 1.0, fork: 0.2, marks: 'none', reef: true, split: true },
  cardinal:     { name: 'Red cardinal', stops: [[0, 356, 70, 36], [0.5, 2, 78, 48], [1, 8, 62, 66]], fin: [356, 70, 44], hh: 1.1, fork: 0.4, marks: 'none', reef: true },
};

const POOLS = {
  ROUND: ['redSnapper', 'goldenTrevally', 'parrotfish', 'mahiMahi', 'coralGrouper', 'pearlSpot', 'rohu'],
  LONG: ['kingfish', 'kingfish', 'yellowfinTuna'],
  STRIPED: ['indianMackerel'],                     // mackerel / bangda dishes look like a real Indian mackerel
  REEF: ['yellowTang', 'clownfish', 'blueTang', 'neonDamsel', 'royalGramma', 'cardinal'],
};

/** The species of a creature from its shape and fixed hue (0..359). Same dish -> same species, always. SALMON / BANGDA keep their own look (null). */
export function speciesFor(shape, hue) {
  const pool = POOLS[shape];
  if (!pool) return null;
  const k = Math.floor(((((Number(hue) || 0) % 360) + 360) % 360) / 360 * pool.length);
  return SPECIES[pool[Math.min(pool.length - 1, k)]];
}

/** Several menu fish of the same shape get DIFFERENT species when possible (so the tank is never one colour). codes = creatures in menu order. */
export function assignSpecies(creatures) {
  const used = {};
  return (creatures || []).map((c) => {
    const pool = POOLS[c.shape];
    if (!pool) return null;
    let k = Math.floor(((((Number(c.hue) || 0) % 360) + 360) % 360) / 360 * pool.length);
    for (let i = 0; i < pool.length && used[c.shape + pool[k]]; i++) k = (k + 1) % pool.length;
    used[c.shape + pool[k]] = true;
    return SPECIES[pool[k]];
  });
}

export const reefPool = () => POOLS.REEF.map((k) => SPECIES[k]);
