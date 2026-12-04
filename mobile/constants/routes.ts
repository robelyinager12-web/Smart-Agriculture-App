import type { Href } from "expo-router";

export function href<Path extends Href>(path: Path): Path {
  return path;
}
