import type { TripPlan } from '../../features/recommendations/types';
import type { DayForecast } from '../types/domain';

export interface TripLeg {
  id: string;
  from: string;
  to: string;
  start: string;
  end: string;
  plan?: TripPlan;
  days?: DayForecast[];
  note?: string;
}

export interface SavedTrip {
  id: string;
  name: string;
  legs: TripLeg[];
  created: number;
}
