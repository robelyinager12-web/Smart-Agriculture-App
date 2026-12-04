export const STAGES = ["PLANNED", "SEEDLING", "VEGETATIVE", "FLOWERING", "FRUITING", "MATURITY", "HARVESTED"] as const;
export const STATUSES = ["ACTIVE", "HARVESTED", "FAILED", "ARCHIVED"] as const;
export const ACTIVITY_TYPES = [
  "PLANTING", "IRRIGATION", "FERTILIZING", "WEEDING", "PEST_CONTROL", "PRUNING", "HARVESTING", "OTHER",
] as const;
// Stored in English because the server's soil guidance looks for these words.
export const SOIL_TYPES = ["Sandy", "Loam", "Clay", "Silt"] as const;
