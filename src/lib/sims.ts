/**
 * PhET simulations, pinned to versions published before 29 March 2026. Those versions stay under CC BY 4.0, which
 * allows commercial use with credit. Newer versions need a paid licence for commercial products
 * (https://phet.colorado.edu/en/licensing/html), so do NOT switch these to "latest" without that licence.
 */
export const SIM_CREDIT =
  "Simulation by PhET Interactive Simulations, University of Colorado Boulder, licensed under CC BY 4.0 (https://phet.colorado.edu).";

export const SIMS: Record<string, { title: string; version: string; about: string }> = {
  "circuit-construction-kit-dc": { title: "Circuit builder", version: "1.4.4", about: "electric circuits, series and parallel, current, voltage" },
  "ohms-law": { title: "Ohm's law", version: "1.4.29", about: "voltage, current and resistance" },
  "faradays-law": { title: "Faraday's law", version: "1.4.23", about: "electromagnetic induction" },
  "magnets-and-electromagnets": { title: "Magnets and electromagnets", version: "1.0.6", about: "magnetic field, compass, electromagnet" },
  "forces-and-motion-basics": { title: "Forces and motion", version: "2.6.2", about: "force, friction, balanced and unbalanced forces" },
  "projectile-motion": { title: "Projectile motion", version: "1.0.33", about: "motion in a plane, projectiles" },
  "pendulum-lab": { title: "Pendulum lab", version: "1.0.33", about: "simple pendulum, time period, oscillations" },
  "hookes-law": { title: "Hooke's law", version: "1.2.3", about: "springs, elasticity, force and extension" },
  "masses-and-springs": { title: "Masses and springs", version: "1.0.28", about: "oscillations, energy in springs" },
  "gravity-and-orbits": { title: "Gravity and orbits", version: "1.6.27", about: "gravitation, Sun, Earth, Moon and satellites" },
  "density": { title: "Density", version: "1.2.8", about: "mass, volume, density, floating and sinking" },
  "under-pressure": { title: "Under pressure", version: "1.1.34", about: "pressure in liquids and the atmosphere" },
  "balancing-act": { title: "Balancing act", version: "1.3.6", about: "levers, turning effect, balance" },
  "wave-on-a-string": { title: "Wave on a string", version: "1.2.2", about: "waves, amplitude, frequency, wavelength" },
  "sound-waves": { title: "Sound waves", version: "1.1.9", about: "sound, pitch, loudness" },
  "bending-light": { title: "Bending light", version: "1.2.4", about: "refraction, prism, total internal reflection" },
  "geometric-optics": { title: "Lenses and mirrors", version: "1.3.15", about: "image formation by lenses and mirrors, ray diagrams" },
  "color-vision": { title: "Colour vision", version: "1.3.5", about: "coloured light, how we see colour" },
  "states-of-matter-basics": { title: "States of matter", version: "1.2.21", about: "solid, liquid, gas, particles, change of state" },
  "gas-properties": { title: "Gas properties", version: "1.1.8", about: "pressure, volume and temperature of a gas, kinetic theory" },
  "build-an-atom": { title: "Build an atom", version: "1.8.5", about: "protons, neutrons, electrons, elements, ions" },
  "isotopes-and-atomic-mass": { title: "Isotopes", version: "1.1.27", about: "isotopes, atomic mass" },
  "molecule-shapes": { title: "Molecule shapes", version: "1.6.18", about: "chemical bonding, VSEPR" },
  "balancing-chemical-equations": { title: "Balancing equations", version: "2.0.3", about: "chemical equations, conservation of mass" },
  "ph-scale-basics": { title: "pH scale", version: "1.7.3", about: "acids, bases, neutral, indicators" },
  "acid-base-solutions": { title: "Acid-base solutions", version: "1.3.13", about: "strong and weak acids and bases" },
  "concentration": { title: "Concentration", version: "1.8.4", about: "solutions, solute, solvent, saturation" },
  "natural-selection": { title: "Natural selection", version: "1.5.13", about: "evolution, adaptation, variation" },
  "gene-expression-essentials": { title: "Gene expression", version: "1.0.35", about: "DNA, RNA, protein synthesis" },
  "neuron": { title: "Neuron", version: "1.1.35", about: "nerve impulse, ions across a membrane" },
  "greenhouse-effect": { title: "Greenhouse effect", version: "1.3.10", about: "climate change, greenhouse gases, atmosphere" },
  "fractions-intro": { title: "Fractions", version: "1.0.31", about: "fractions, numerator and denominator" },
  "area-builder": { title: "Area builder", version: "1.1.36", about: "area and perimeter" },
  "arithmetic": { title: "Multiplication tables", version: "1.2.7", about: "multiplication, factors, division" },
  "number-line-integers": { title: "Integers on a number line", version: "1.2.11", about: "integers, negative numbers, absolute value" },
  "function-builder": { title: "Function builder", version: "1.2.16", about: "functions, input and output, patterns" },
  "graphing-lines": { title: "Graphing lines", version: "1.4.6", about: "linear equations, slope, intercept" },
  "graphing-quadratics": { title: "Graphing quadratics", version: "1.4.2", about: "quadratic polynomials, parabola" },
  "trig-tour": { title: "Trigonometry tour", version: "1.1.6", about: "sine, cosine, tangent, unit circle" },
  "plinko-probability": { title: "Plinko probability", version: "1.1.35", about: "probability, histograms, binomial distribution" },
};

export const SIM_IDS = Object.keys(SIMS);

const LOCALE: Record<string, string> = {
  Hindi: "hi", Kannada: "kn", Tamil: "ta", Telugu: "te", Malayalam: "ml", Marathi: "mr", Bengali: "bn", Gujarati: "gu",
};

/** The official PhET address of the pinned version, in the lesson's language when PhET has it (English otherwise). */
export function simUrl(id: string, language?: string) {
  const s = SIMS[id];
  if (!s) return "";
  const locale = LOCALE[language ?? ""] ?? "en";
  return `https://phet.colorado.edu/sims/html/${id}/${s.version}/${id}_all.html?locale=${locale}`;
}
