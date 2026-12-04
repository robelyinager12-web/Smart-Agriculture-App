import type { Href } from "expo-router";

// Accepts any path string, so new screens never fail type-checking before Expo regenerates its route list.
export const href = (path: string): Href => path as unknown as Href;
