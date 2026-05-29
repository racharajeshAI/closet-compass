import type { TripPlan } from '../../features/recommendations/types';
import type { DayForecast } from '../types/domain';

export interface SavedTrip {
  id: string;
  from: string;
  to: string;
  start: string;
  end: string;
  created: number;
  plan: TripPlan;
  days: DayForecast[];
  note: string;
}
