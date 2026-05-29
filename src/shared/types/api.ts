// Backend contract DTOs. These mirror future REST endpoints so the web client
// and a later iOS client can share one shape. Not wired to a server yet.
import type { Category, Warmth, WeatherSnapshot } from './domain';

export interface UserPreferences {
  units: 'imperial' | 'metric';
  formality: 'loungewear' | 'casual' | 'smart-casual' | 'formal';
  dislikedColors: string[];
  dislikedItemIds: string[];
}

export interface WardrobeItem {
  id: string;
  name: string;
  type: string;
  category: Category;
  color: string;
  hex: string;
  pattern: string;
  warmth: Warmth;
  formality: string;
  aiConfidence?: number;
  imagePath?: string;        // server storage path (signed URL fetched separately)
  createdAt: string;
}

export interface RecommendationReason {
  bucket: string;
  feelsLike: number;
  factors: string[];         // e.g. ["rain likely", "UV high"]
  colorTip: string;
  palette: string[];
}

export interface OutfitRecommendation {
  id?: string;
  itemIds: string[];
  reason: RecommendationReason;
  suggestion: string;
}

export interface TripRecommendation {
  overview: string;
  packingList: string[];
  days: {
    date: string; label: string;
    sessions: (OutfitRecommendation & { session: string; emoji: string; weather: WeatherSnapshot })[];
  }[];
}

export interface GarmentAnalysisResponse {
  name: string;
  type: string;
  category: Category;
  color: string;
  hex: string;
  pattern: string;
  warmth: Warmth;
  formality: string;
  confidence: number;        // 0..1
}
