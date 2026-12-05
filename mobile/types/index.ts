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

export interface Category { id: string; nameEn: string; nameAm: string | null }

export interface Product {
  id: string;
  sellerId: string;
  categoryId: string;
  name: string;
  description: string | null;
  pricePerUnit: string;
  unit: string;
  quantityAvailable: string;
  imageUrls: string[];
  region: string | null;
  status: "AVAILABLE" | "SOLD_OUT" | "HIDDEN";
  category?: Category;
  seller?: { id: string; fullName: string; phone?: string | null; email?: string | null };
}

export interface Party { id: string; fullName: string; phone: string | null }

export interface OrderItem {
  id: string;
  quantity: string;
  unitPrice: string;
  product: { id: string; name: string; unit: string; imageUrls: string[] };
}

export interface Order {
  id: string;
  status: string;
  totalAmount: string;
  deliveryAddress: string | null;
  note: string | null;
  createdAt: string;
  items: OrderItem[];
  buyer: Party;
  seller: Party;
}

export interface Prediction { label: string; confidence: number }

export interface DiseaseResult {
  id: string;
  imageUrl: string;
  predictedDisease: string;
  confidence: number;
  alternatives: Prediction[] | null;
  treatment: string | null;
  isReliable: boolean;
  needsExpertReview: boolean;
  createdAt: string;
  warning?: { en: string; am: string } | null;
  disclaimer?: string;
}

export interface FertilizerResult {
  id: string;
  cropName: string;
  stage: string;
  fertilizerType: string;
  applicationRate: string;
  guidance: string;
  safetyNotes: string;
  soilNotes: string[];
  disclaimer: string;
}

export interface CropAdvice {
  recommendations: { crop: string; crop_am: string; fit_percent: number; reasons: string[] }[];
  inputs_used: string[];
  disclaimer: string;
}
