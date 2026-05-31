export interface OutfitSession {
  session: string; emoji: string;
  temp: number; feelsLike: number; code: number;
  itemIds: string[];
  why: string; colors: string; palette: string[];
  factors: string[];
  suggestion: string;
  harmony?: number; // 0–100 color coordination score
  reuse?: { id: string; name: string; count: number }[]; // items used multiple times
}
export interface PackItem {
  id: string; name: string; type: string; category: string; color: string; hex: string;
  image: string; warmth: string; daysUsed: number; totalSessions: number;
}
export interface PlanDay { date: string; label: string; sessions: OutfitSession[]; }
export type Occasion = 'casual' | 'work' | 'date' | 'gym' | 'rain' | 'travel' | 'trek';

export interface TripPlan {
  overview: string;
  packingList: string[];
  packItems: PackItem[];
  extras: string[];
  days: PlanDay[];
  occasion?: Occasion;
}
