export type Role = "FARMER" | "BUYER" | "EXPERT" | "ADMIN";

export interface User {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  role: Role;
  language: "EN" | "AM";
  avatarUrl: string | null;
}

export interface RegisterInput {
  fullName: string;
  email?: string;
  phone?: string;
  password: string;
  role: "FARMER" | "BUYER" | "EXPERT";
  language: "EN" | "AM";
}

export interface Paged<T> {
  items: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface Tip { code: string; en: string; am: string }

export interface CurrentWeather {
  location: { name?: string; country?: string; lat: number; lon: number };
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  condition?: string;
  description?: string;
  icon?: string;
  rainProbability: number;
  recommendations: Tip[];
  source: string;
  fetchedAt: string;
}

export interface ForecastDay {
  date: string;
  tempMin: number;
  tempMax: number;
  humidity: number;
  rainProbability: number;
  rainMm: number;
  condition?: string;
  description?: string;
  icon?: string;
  recommendations: Tip[];
}

export interface Forecast {
  location: { name?: string; lat: number; lon: number };
  days: ForecastDay[];
  source: string;
  fetchedAt: string;
}

export interface Farm {
  id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface FarmFull extends Farm {
  region: string | null;
  zone: string | null;
  woreda: string | null;
  sizeHectares: string | null;
  soilType: string | null;
  soilPh: string | null;
  irrigationType: string | null;
  _count?: { crops: number };
}

export interface Activity {
  id: string;
  type: string;
  description: string | null;
  activityDate: string;
}

export interface Crop {
  id: string;
  farmId: string;
  name: string;
  variety: string | null;
  areaHectares: string | null;
  plantingDate: string | null;
  expectedHarvestDate: string | null;
  stage: string;
  status: string;
  notes: string | null;
  farm?: { id: string; name: string };
  activities?: Activity[];
}
