/* Region names in plain Spanish and English, and the one line about a region where it can be
   checked. Names come from the atlas names in data/regions.json (the "Left-" and "Right-" prefixes
   are removed; the side is added from the "hemi" field). Regions 27 and 68 are called "entorhinal"
   in the data; the report calls them transentorhinal, so the report's name is used here. */

const BASE_NAMES = {
  lateralorbitofrontal: { es: "Orbitofrontal lateral", en: "Lateral orbitofrontal" },
  parsorbitalis: { es: "Parte orbital del frontal inferior", en: "Pars orbitalis" },
  frontalpole: { es: "Polo frontal", en: "Frontal pole" },
  medialorbitofrontal: { es: "Orbitofrontal medial", en: "Medial orbitofrontal" },
  parstriangularis: { es: "Parte triangular del frontal inferior", en: "Pars triangularis" },
  parsopercularis: { es: "Parte opercular del frontal inferior", en: "Pars opercularis" },
  rostralmiddlefrontal: { es: "Frontal medio rostral", en: "Rostral middle frontal" },
  superiorfrontal: { es: "Frontal superior", en: "Superior frontal" },
  caudalmiddlefrontal: { es: "Frontal medio caudal", en: "Caudal middle frontal" },
  precentral: { es: "Circunvolución precentral", en: "Precentral gyrus" },
  paracentral: { es: "Lóbulo paracentral", en: "Paracentral lobule" },
  rostralanteriorcingulate: { es: "Cingulado anterior rostral", en: "Rostral anterior cingulate" },
  caudalanteriorcingulate: { es: "Cingulado anterior caudal", en: "Caudal anterior cingulate" },
  posteriorcingulate: { es: "Cingulado posterior", en: "Posterior cingulate" },
  isthmuscingulate: { es: "Istmo del cingulado", en: "Isthmus of the cingulate" },
  postcentral: { es: "Circunvolución postcentral", en: "Postcentral gyrus" },
  supramarginal: { es: "Circunvolución supramarginal", en: "Supramarginal gyrus" },
  superiorparietal: { es: "Parietal superior", en: "Superior parietal" },
  inferiorparietal: { es: "Parietal inferior", en: "Inferior parietal" },
  precuneus: { es: "Precúneo", en: "Precuneus" },
  cuneus: { es: "Cúneo", en: "Cuneus" },
  pericalcarine: { es: "Pericalcarina", en: "Pericalcarine" },
  lateraloccipital: { es: "Occipital lateral", en: "Lateral occipital" },
  lingual: { es: "Lingual", en: "Lingual" },
  fusiform: { es: "Circunvolución fusiforme", en: "Fusiform gyrus" },
  parahippocampal: { es: "Parahipocampal", en: "Parahippocampal" },
  temporalpole: { es: "Polo temporal", en: "Temporal pole" },
  inferiortemporal: { es: "Temporal inferior", en: "Inferior temporal" },
  middletemporal: { es: "Temporal medio", en: "Middle temporal" },
  bankssts: { es: "Surco temporal superior (bancos)", en: "Banks of the superior temporal sulcus" },
  superiortemporal: { es: "Temporal superior", en: "Superior temporal" },
  transversetemporal: { es: "Temporal transverso", en: "Transverse temporal" },
  insula: { es: "Ínsula", en: "Insula" },
  "Thalamus-Proper": { es: "Tálamo", en: "Thalamus" },
  Caudate: { es: "Núcleo caudado", en: "Caudate nucleus" },
  Putamen: { es: "Putamen", en: "Putamen" },
  Pallidum: { es: "Globo pálido", en: "Pallidum" },
  "Accumbens-area": { es: "Núcleo accumbens", en: "Nucleus accumbens" },
  Hippocampus: { es: "Hipocampo", en: "Hippocampus" },
  Amygdala: { es: "Amígdala", en: "Amygdala" },
  "Brain-Stem": { es: "Tronco del encéfalo", en: "Brainstem", side: false },
};

// Regions 27 and 68 (ids in the data): the report's name.
const ID_NAMES = {
  27: { es: "Transentorrinal", en: "Transentorhinal" },
  68: { es: "Transentorrinal", en: "Transentorhinal" },
};

// The one line about a region, only where the report or the readings support it.
// Keyed by region id. Other regions show their name only.
export const REGION_LINES = {
  27: {
    es: "Aquí empieza la tau mal plegada, según el informe.",
    en: "Where misfolded tau starts, according to the report.",
  },
  68: {
    es: "Aquí empieza la tau mal plegada, según el informe.",
    en: "Where misfolded tau starts, according to the report.",
  },
};

/* The name of a region (an entry of data/regions.json) in language lang ("es" or "en"),
   with its side in brackets, e.g. "Hipocampo (izquierdo)" or "Hippocampus (left)". */
export function regionName(region, lang) {
  const base = ID_NAMES[region.id] || BASE_NAMES[region.name.replace(/^(Left|Right)-/, "")];
  const text = base[lang];
  if (base.side === false) return text;
  const side = region.hemi === "left"
    ? (lang === "es" ? "izquierdo" : "left")
    : (lang === "es" ? "derecho" : "right");
  return `${text} (${side})`;
}
