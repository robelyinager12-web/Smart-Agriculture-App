const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

if (!configuredApiUrl) {
  throw new Error("Set EXPO_PUBLIC_API_URL in the mobile app environment.");
}

export const API_URL = configuredApiUrl.replace(/\/+$/, "");
