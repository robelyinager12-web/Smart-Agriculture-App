import { CropStage } from "@prisma/client";

export type Family = "cereal" | "pulse" | "vegetable" | "coffee" | "general";
type Step = { fertilizerType: string; guidance: string };

const FAMILIES: Record<Exclude<Family, "general">, string[]> = {
  cereal: ["teff", "wheat", "barley", "maize", "corn", "sorghum", "millet", "oat", "rice", "ጤፍ", "ስንዴ", "ገብስ", "በቆሎ", "ማሽላ"],
  pulse: ["bean", "faba", "chickpea", "lentil", "pea", "haricot", "soybean", "soya", "groundnut", "peanut", "ባቄላ", "ምስር", "ሽምብራ", "አተር"],
  vegetable: ["tomato", "onion", "potato", "cabbage", "carrot", "pepper", "lettuce", "garlic", "kale", "ቲማቲም", "ሽንኩርት", "ድንች", "ጎመን"],
  coffee: ["coffee", "ቡና"],
};

export function familyOf(name: string): Family {
  const n = name.toLowerCase();
  for (const [family, words] of Object.entries(FAMILIES)) {
    if (words.some((w) => n.includes(w))) return family as Family;
  }
  return "general";
}

const NONE = (why: string): Step => ({ fertilizerType: "No extra fertilizer needed now", guidance: why });

const TABLE: Record<Family, Partial<Record<CropStage, Step>>> = {
  cereal: {
    PLANNED: { fertilizerType: "Basal fertilizer: NPS or DAP, plus compost or manure if available", guidance: "Apply the phosphorus-containing basal fertilizer at or just before planting and mix it into the soil." },
    SEEDLING: { fertilizerType: "Basal fertilizer: NPS or DAP", guidance: "If not yet applied, place it in the soil beside (not touching) the seed or seedlings." },
    VEGETATIVE: { fertilizerType: "Urea (nitrogen) top-dressing", guidance: "Nitrogen is commonly applied in split doses during early vegetative growth. Apply on moist soil when no heavy rain is forecast." },
    FLOWERING: NONE("Avoid late nitrogen. Focus on water, weeds and pest monitoring."),
    FRUITING: NONE("Avoid new nitrogen. Keep fields weed-free and watch for disease."),
    MATURITY: NONE("Stop fertilizing and prepare for harvest."),
    HARVESTED: { fertilizerType: "Organic matter (crop residue, compost)", guidance: "Return residues or compost to restore soil organic matter before the next season." },
  },
  pulse: {
    PLANNED: { fertilizerType: "Basal phosphorus (NPS, DAP or TSP); rhizobium inoculant if available", guidance: "Pulses make much of their own nitrogen, so avoid heavy nitrogen. Apply phosphorus at planting." },
    SEEDLING: { fertilizerType: "Basal phosphorus only", guidance: "Do not add nitrogen top-dressing; it can reduce nodulation." },
    VEGETATIVE: NONE("Avoid nitrogen top-dressing. Control weeds and keep moisture steady."),
    FLOWERING: NONE("Ensure enough soil moisture. Extra nitrogen is not needed."),
    FRUITING: NONE("Keep moisture steady and monitor for pests and disease."),
    MATURITY: NONE("Stop inputs and prepare for harvest."),
    HARVESTED: { fertilizerType: "Crop residue and compost", guidance: "Leave roots and residues in the soil; pulses help following crops." },
  },
  vegetable: {
    PLANNED: { fertilizerType: "Well-rotted compost or manure, plus basal NPK or NPS", guidance: "Mix organic matter and basal fertilizer into the bed before planting." },
    SEEDLING: { fertilizerType: "Light starter feeding (compost tea or diluted NPK)", guidance: "Keep fertilizer away from direct contact with young roots." },
    VEGETATIVE: { fertilizerType: "Nitrogen (urea or compost) in small split applications", guidance: "Apply small amounts every few weeks and water in. Avoid excess, which gives soft growth prone to disease." },
    FLOWERING: { fertilizerType: "Balanced NPK with more potassium and phosphorus", guidance: "Reduce nitrogen to avoid too many leaves and few fruits." },
    FRUITING: { fertilizerType: "Potassium-rich feeding (NPK)", guidance: "Keep watering regular to avoid fruit cracking and blossom-end problems." },
    MATURITY: NONE("Stop feeding and harvest as the crop ripens."),
    HARVESTED: { fertilizerType: "Compost or manure", guidance: "Add organic matter and rotate to a different crop family." },
  },
  coffee: {
    PLANNED: { fertilizerType: "Compost or manure in the planting hole, plus phosphorus", guidance: "Mix well-rotted organic matter with topsoil in the hole before planting." },
    SEEDLING: { fertilizerType: "Compost; light NPK only if a soil test recommends it", guidance: "Mulch around the seedling and protect it with shade." },
    VEGETATIVE: { fertilizerType: "Compost or manure plus NPK per soil test", guidance: "Apply at the start of the rains, in the area under the canopy edge." },
    FLOWERING: NONE("Avoid disturbing the soil. Maintain shade and moisture."),
    FRUITING: { fertilizerType: "Potassium-containing NPK per soil test", guidance: "Apply only if a soil test or local advisor recommends it." },
    MATURITY: NONE("Prepare for harvest; avoid new fertilizer."),
    HARVESTED: { fertilizerType: "Compost and mulch", guidance: "After harvest, add compost and mulch and prune as advised locally." },
  },
  general: {},
};

const DEFAULT_STEP: Step = {
  fertilizerType: "Soil-test-based fertilizer plus compost or manure",
  guidance: "We have no specific guidance for this crop. Use organic matter and ask your local agriculture office or an expert for a recommendation.",
};

export const stepFor = (family: Family, stage: CropStage): Step => TABLE[family][stage] ?? DEFAULT_STEP;

export function soilNotes(soilType?: string | null, ph?: number | null): string[] {
  const notes: string[] = [];
  if (ph != null && ph < 5.5) notes.push("Your soil is acidic (pH below 5.5). Liming may help; ask a local advisor. Phosphorus can be less available.");
  if (ph != null && ph > 7.5) notes.push("Your soil is alkaline (pH above 7.5). Organic matter helps, and some micronutrients may be low.");
  const t = (soilType ?? "").toLowerCase();
  if (t.includes("sand")) notes.push("Sandy soil loses nutrients quickly. Use smaller, more frequent applications and add organic matter.");
  if (t.includes("clay")) notes.push("Clay soil holds water. Avoid applying before heavy rain and keep drainage open.");
  return notes;
}

export const APPLICATION_RATE =
  "The correct amount depends on your soil test, field size and local recommendations. Ask your woreda agriculture office or an expert in the Consultation tab for the rate.";

export const SAFETY_NOTES = [
  "Wear gloves, long sleeves and a face mask when handling fertilizer.",
  "Do not apply before heavy rain, near streams, wells or drinking water.",
  "Wash hands and tools after use and never eat or drink while applying.",
  "Store fertilizer dry, closed and out of reach of children and animals.",
  "Never mix different fertilizers or chemicals unless the label says it is safe.",
].join(" ");
