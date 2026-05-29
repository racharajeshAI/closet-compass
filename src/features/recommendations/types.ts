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
export interface PlanDay { date: string; label: string; sessions: OutfitSession[]; }
export interface TripPlan { overview: string; packingList: string[]; days: PlanDay[]; }
