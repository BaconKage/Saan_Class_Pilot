/**
 * The diagram library. Each picture is drawn in src/components/diagram-art.tsx on a 240 x 160 canvas.
 * Here: its parts, with the default label and the point [x, y] the label line touches.
 * The AI chooses a diagram and writes the labels in the lesson's language; teachers can change both.
 */
export interface DiagramDef {
  title: string;
  about: string;
  parts: Record<string, [label: string, x: number, y: number, side?: "l" | "r"]>;
}

export const LIBRARY: Record<string, DiagramDef> = {
  /* ---------- biology ---------- */
  heart: { title: "Human heart", about: "circulation", parts: {
    "superior-vena-cava": ["Superior vena cava", 86, 24], "right-atrium": ["Right atrium", 88, 68], "right-ventricle": ["Right ventricle", 98, 106],
    "inferior-vena-cava": ["Inferior vena cava", 68, 134], aorta: ["Aorta", 152, 16], "pulmonary-artery": ["Pulmonary artery", 150, 41],
    "pulmonary-veins": ["Pulmonary veins", 186, 68], "left-atrium": ["Left atrium", 154, 66], "left-ventricle": ["Left ventricle", 146, 106],
    septum: ["Septum", 122, 124, "l"],
  } },
  "plant-cell": { title: "Plant cell", about: "cell structure", parts: {
    "cell-wall": ["Cell wall", 42, 22], "cell-membrane": ["Cell membrane", 47, 60], chloroplast: ["Chloroplast", 70, 40], cytoplasm: ["Cytoplasm", 60, 88],
    mitochondrion: ["Mitochondrion", 72, 128], nucleus: ["Nucleus", 172, 54], vacuole: ["Large vacuole", 146, 98], golgi: ["Golgi body", 178, 124], "endoplasmic-reticulum": ["Endoplasmic reticulum", 186, 80],
  } },
  "animal-cell": { title: "Animal cell", about: "cell structure", parts: {
    "cell-membrane": ["Cell membrane", 50, 62], cytoplasm: ["Cytoplasm", 76, 96], mitochondrion: ["Mitochondrion", 84, 48], lysosome: ["Lysosome", 78, 122],
    nucleus: ["Nucleus", 138, 70], nucleolus: ["Nucleolus", 126, 78, "r"], "endoplasmic-reticulum": ["Endoplasmic reticulum", 162, 96], golgi: ["Golgi body", 160, 124], ribosome: ["Ribosomes", 172, 50],
  } },
  eye: { title: "Human eye", about: "structure of the eye", parts: {
    cornea: ["Cornea", 58, 80], iris: ["Iris", 77, 58], pupil: ["Pupil", 78, 80], lens: ["Lens", 92, 88], "ciliary-muscle": ["Ciliary muscles", 88, 112],
    retina: ["Retina", 176, 56], "vitreous-humour": ["Vitreous humour", 140, 80], "optic-nerve": ["Optic nerve", 200, 98], sclera: ["Sclera", 146, 25],
  } },
  digestive: { title: "Digestive system", about: "human digestion", parts: {
    mouth: ["Mouth", 104, 18], oesophagus: ["Food pipe (oesophagus)", 118, 42], liver: ["Liver", 92, 70], "gall-bladder": ["Gall bladder", 101, 82],
    stomach: ["Stomach", 142, 72], pancreas: ["Pancreas", 132, 90], "small-intestine": ["Small intestine", 126, 116], "large-intestine": ["Large intestine", 90, 116], rectum: ["Rectum", 120, 144],
  } },
  lungs: { title: "Breathing system", about: "respiration in humans", parts: {
    nose: ["Nasal cavity", 104, 20], larynx: ["Voice box (larynx)", 117, 37], trachea: ["Windpipe (trachea)", 120, 52], bronchi: ["Bronchi", 108, 73],
    lung: ["Lung", 76, 96], bronchioles: ["Bronchioles", 152, 96], alveoli: ["Air sacs (alveoli)", 163, 113], diaphragm: ["Diaphragm", 160, 140],
  } },
  neuron: { title: "Nerve cell (neuron)", about: "nervous system", parts: {
    dendrites: ["Dendrites", 26, 46], "cell-body": ["Cell body", 48, 92], nucleus: ["Nucleus", 54, 78], axon: ["Axon", 101, 80, "r"],
    "myelin-sheath": ["Myelin sheath", 136, 74], "axon-terminals": ["Nerve endings", 214, 100],
  } },
  flower: { title: "Parts of a flower", about: "reproduction in plants", parts: {
    stigma: ["Stigma", 120, 34, "r"], style: ["Style", 120, 56, "r"], ovary: ["Ovary", 126, 92, "r"], ovule: ["Ovules", 119, 96, "l"], anther: ["Anther", 95, 45], filament: ["Filament", 101, 68],
    petal: ["Petal", 60, 60], sepal: ["Sepal", 84, 108], receptacle: ["Receptacle", 124, 114], stalk: ["Stalk (pedicel)", 121, 140, "r"],
  } },
  photosynthesis: { title: "Photosynthesis", about: "how plants make food", parts: {
    sunlight: ["Sunlight", 46, 30], "carbon-dioxide": ["Carbon dioxide", 56, 84], water: ["Water from the roots", 110, 146], oxygen: ["Oxygen", 194, 58], glucose: ["Glucose (food)", 152, 112], chlorophyll: ["Chlorophyll in the leaf", 146, 72],
  } },
  "plant-parts": { title: "Parts of a plant", about: "plants", parts: {
    flower: ["Flower", 120, 22], bud: ["Bud", 153, 43], leaf: ["Leaf", 82, 66], stem: ["Stem", 121, 84], fruit: ["Fruit", 149, 79], root: ["Root", 112, 134], soil: ["Soil", 186, 122],
  } },
  urinary: { title: "Excretory system", about: "human excretion", parts: {
    kidney: ["Kidney", 80, 54], "renal-artery": ["Renal artery", 104, 50, "l"], "renal-vein": ["Renal vein", 138, 58], aorta: ["Aorta", 126, 20], "vena-cava": ["Vena cava", 114, 24], ureter: ["Ureter", 149, 92], bladder: ["Urinary bladder", 132, 126], urethra: ["Urethra", 120, 150, "l"],
  } },
  dna: { title: "DNA double helix", about: "genetics", parts: {
    backbone: ["Sugar-phosphate backbone", 62, 57], "base-pair": ["Base pair", 90, 70, "l"], adenine: ["Adenine with thymine", 157, 70], guanine: ["Guanine with cytosine", 182, 90],
  } },

  /* ---------- physics ---------- */
  circuit: { title: "Electric circuit", about: "current electricity", parts: {
    cell: ["Cell (battery)", 116, 134, "l"], switch: ["Switch", 62, 78], ammeter: ["Ammeter", 187, 78], resistor: ["Resistor", 96, 30], voltmeter: ["Voltmeter", 87, 60, "l"], bulb: ["Bulb", 156, 26], current: ["Direction of current", 173, 106],
  } },
  "series-parallel": { title: "Series and parallel circuits", about: "electric circuits", parts: {
    series: ["Series: one path", 60, 34], "series-bulbs": ["Same current in every bulb", 44, 34, "l"], "series-cell": ["Cell", 60, 118, "l"],
    parallel: ["Parallel: separate paths", 180, 34], "parallel-bulbs": ["Same voltage across every bulb", 180, 72], "parallel-cell": ["Cell", 180, 118],
  } },
  magnet: { title: "Bar magnet", about: "magnetic field", parts: {
    "north-pole": ["North pole", 78, 87], "south-pole": ["South pole", 162, 87], "field-lines": ["Magnetic field lines", 176, 42], "strong-field": ["Lines are closest at the poles: strongest field", 68, 62],
  } },
  "convex-lens": { title: "Convex lens", about: "ray diagram, image formation", parts: {
    object: ["Object", 30, 52], lens: ["Convex lens", 116, 24, "r"], "optical-centre": ["Optical centre (O)", 119, 82, "l"], f1: ["Focus (F₁)", 82, 80], f2: ["Focus (F₂)", 158, 80], "principal-axis": ["Principal axis", 226, 80], image: ["Image: real, inverted, smaller", 186, 98],
  } },
  "concave-mirror": { title: "Concave mirror", about: "ray diagram, reflection", parts: {
    object: ["Object", 32, 52], "centre-of-curvature": ["Centre of curvature (C)", 78, 80], focus: ["Focus (F)", 135, 82, "r"], pole: ["Pole (P)", 192, 80], mirror: ["Concave mirror", 185, 40], image: ["Image: real, inverted, smaller", 104, 92],
  } },
  prism: { title: "Dispersion by a prism", about: "light, spectrum", parts: {
    "white-light": ["White light", 40, 88], prism: ["Glass prism", 112, 56, "l"], red: ["Red bends least", 208, 70], violet: ["Violet bends most", 208, 118], spectrum: ["Spectrum (VIBGYOR)", 212, 94],
  } },
  wave: { title: "Parts of a wave", about: "waves and sound", parts: {
    crest: ["Crest", 42, 40], trough: ["Trough", 88, 120, "l"], amplitude: ["Amplitude", 133, 58, "r"], wavelength: ["Wavelength", 100, 24, "r"], "mean-position": ["Mean position", 222, 80],
  } },
  forces: { title: "Forces on a block", about: "forces, friction, free-body diagram", parts: {
    normal: ["Normal reaction", 120, 26], weight: ["Weight (gravity)", 120, 142, "l"], applied: ["Applied force", 198, 74], friction: ["Friction", 48, 96], surface: ["Surface", 200, 108],
  } },
  lever: { title: "Lever", about: "simple machines, turning effect", parts: {
    load: ["Load", 46, 62], effort: ["Effort", 204, 46], fulcrum: ["Fulcrum", 100, 112, "l"], "load-arm": ["Load arm", 72, 128], "effort-arm": ["Effort arm", 152, 128],
  } },

  /* ---------- chemistry ---------- */
  atom: { title: "Structure of an atom", about: "atomic structure (carbon shown)", parts: {
    nucleus: ["Nucleus", 114, 86, "l"], proton: ["Proton (+)", 126, 76, "r"], neutron: ["Neutron (no charge)", 131, 89, "r"], electron: ["Electron (−)", 120, 14, "r"], shell: ["Shell (orbit)", 71, 40],
  } },
  "states-of-matter": { title: "States of matter", about: "particles in solids, liquids and gases", parts: {
    solid: ["Solid: particles fixed, close together", 40, 118], liquid: ["Liquid: particles close, can slide", 97, 126, "l"], gas: ["Gas: particles far apart, move freely", 200, 74],
  } },
  distillation: { title: "Distillation", about: "separating mixtures", parts: {
    thermometer: ["Thermometer", 70, 22], flask: ["Distillation flask", 54, 82], mixture: ["Mixture", 66, 98], burner: ["Burner", 70, 136], condenser: ["Condenser", 140, 66], "water-in": ["Cold water in", 160, 94], "water-out": ["Warm water out", 118, 44, "r"], distillate: ["Pure liquid (distillate)", 200, 136],
  } },
  electrolysis: { title: "Electrolysis", about: "chemical effects of current", parts: {
    battery: ["Battery", 120, 22], anode: ["Anode (+)", 94, 84], cathode: ["Cathode (−)", 146, 84], electrolyte: ["Electrolyte", 120, 134, "l"], "gas-bubbles": ["Gas bubbles", 158, 92], ions: ["Ions move to the electrodes", 120, 112, "r"],
  } },

  /* ---------- geography ---------- */
  "water-cycle": { title: "The water cycle", about: "evaporation, condensation, rain", parts: {
    sun: ["Heat of the Sun", 30, 26], evaporation: ["Evaporation", 52, 96], transpiration: ["Transpiration", 122, 98, "r"], condensation: ["Condensation", 90, 40, "l"], precipitation: ["Precipitation", 168, 74], runoff: ["Run-off", 176, 116], groundwater: ["Groundwater", 190, 146], collection: ["Collection", 40, 128],
  } },
  "earth-layers": { title: "Layers of the Earth", about: "interior of the Earth", parts: {
    crust: ["Crust", 172, 41], mantle: ["Mantle", 156, 62], "outer-core": ["Outer core (liquid)", 141, 77], "inner-core": ["Inner core (solid)", 126, 80, "r"], surface: ["Surface", 62, 66],
  } },
  volcano: { title: "Inside a volcano", about: "volcanoes", parts: {
    "ash-cloud": ["Ash and gases", 100, 22], crater: ["Crater", 120, 46, "r"], vent: ["Vent", 120, 78, "r"], lava: ["Lava flow", 90, 78], "magma-chamber": ["Magma chamber", 112, 138, "l"], layers: ["Layers of ash and lava", 166, 100],
  } },
  "solar-system": { title: "The solar system", about: "planets", parts: {
    sun: ["Sun", 14, 46, "l"], mercury: ["Mercury", 43, 77, "l"], venus: ["Venus", 60, 84.5, "l"], earth: ["Earth", 79, 75, "l"], mars: ["Mars", 97, 83.5, "l"], jupiter: ["Jupiter", 127, 67, "r"], saturn: ["Saturn", 165, 91, "r"], uranus: ["Uranus", 199, 73, "r"], neptune: ["Neptune", 225, 87, "r"],
  } },
  "globe-lines": { title: "Lines on the globe", about: "latitudes and heat zones", parts: {
    "arctic-circle": ["Arctic Circle (66½° N)", 94, 28], "tropic-cancer": ["Tropic of Cancer (23½° N)", 65, 56], equator: ["Equator (0°)", 185, 80], "tropic-capricorn": ["Tropic of Capricorn (23½° S)", 65, 104], "antarctic-circle": ["Antarctic Circle (66½° S)", 146, 132], "north-pole": ["North Pole", 120, 15, "r"], "south-pole": ["South Pole", 120, 145, "l"], "torrid-zone": ["Torrid zone", 166, 66], "temperate-zone": ["Temperate zone", 160, 42],
  } },
  soil: { title: "Soil profile", about: "layers of soil", parts: {
    humus: ["Humus", 84, 38], topsoil: ["Topsoil", 84, 56], subsoil: ["Subsoil", 156, 82], "weathered-rock": ["Broken rock", 84, 112], bedrock: ["Bedrock", 156, 142], roots: ["Roots", 142, 52],
  } },

  /* ---------- mathematics ---------- */
  "right-triangle": { title: "Right-angled triangle", about: "Pythagoras, trigonometry", parts: {
    hypotenuse: ["Hypotenuse", 116, 70, "l"], perpendicular: ["Perpendicular (opposite side)", 186, 80], base: ["Base (adjacent side)", 116, 132, "l"], angle: ["Angle θ", 74, 124, "l"], "right-angle": ["Right angle (90°)", 180, 126],
  } },
  circle: { title: "Parts of a circle", about: "circles", parts: {
    centre: ["Centre (O)", 120, 80, "l"], radius: ["Radius", 146, 95, "r"], diameter: ["Diameter", 90, 80, "l"], chord: ["Chord", 112, 34, "l"], arc: ["Arc", 172, 53], sector: ["Sector", 136, 118, "r"], tangent: ["Tangent", 200, 138, "r"], circumference: ["Circumference", 63, 98],
  } },
};

/** Diagrams drawn from numbers or words the lesson supplies. */
export const DATA_DIAGRAMS: Record<string, { title: string; how: string }> = {
  graph: { title: "Graph of an equation", how: "curves = 1-3 functions of x written like x^2-3*x+2, 2*sin(x), sqrt(x), abs(x), exp(x), ln(x); items = points to mark, each with label, value = x and group = y as text; x_range and y_range = [min, max]; titles = [x axis, y axis]" },
  "bar-chart": { title: "Bar chart", how: "items = 2-8 bars with label and value; titles = [what the values measure, with the unit]" },
  "pie-chart": { title: "Pie chart", how: "items = 2-6 slices with label and value" },
  "number-line": { title: "Number line", how: "x_range = [first, last whole number]; items = numbers to mark with label and value" },
  fractions: { title: "Fraction bars", how: "items = 1-4 fractions, label written like 3/4" },
  pyramid: { title: "Pyramid", how: "items = 3-5 levels from top to bottom (food pyramid, social order)" },
  tree: { title: "Classification tree", how: "items = the root first with group empty, then 2-5 branches with group = the root's label, then 0-4 leaves per branch with group = that branch's label" },
  venn: { title: "Venn diagram", how: "titles = [left circle, right circle]; items = 2-4 entries per region with group = left, right or both" },
};

export const DIAGRAM_IDS = [...Object.keys(LIBRARY), ...Object.keys(DATA_DIAGRAMS)];

export interface DiagramData {
  name: string;
  labels?: { part: string; text: string }[];
  items?: { label: string; value: number; group: string }[];
  curves?: { expression: string; label: string }[];
  x_range?: number[];
  y_range?: number[];
  titles?: string[];
}

export const diagramTitle = (name: string) => LIBRARY[name]?.title ?? DATA_DIAGRAMS[name]?.title ?? "Diagram";

/** The labels to show: the lesson's own when they name real parts, otherwise the defaults. */
export function diagramLabels(d: DiagramData | undefined): { part: string; text: string }[] {
  const def = d && LIBRARY[d.name];
  if (!def) return [];
  const own = (d.labels ?? []).filter((l) => def.parts[l.part] && l.text?.trim());
  const seen = new Set<string>();
  const unique = own.filter((l) => !seen.has(l.part) && seen.add(l.part));
  return unique.length ? unique : Object.entries(def.parts).map(([part, [text]]) => ({ part, text }));
}

/** One line per diagram for the AI's instructions. */
export function diagramGuide() {
  const lib = Object.entries(LIBRARY).map(([id, d]) => `  - ${id} (${d.about}): ${Object.keys(d.parts).join(", ")}`).join("\n");
  const data = Object.entries(DATA_DIAGRAMS).map(([id, d]) => `  - ${id}: ${d.how}`).join("\n");
  return { lib, data };
}
