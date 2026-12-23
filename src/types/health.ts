export type ActivityType = "earn" | "redeem";

export interface ActivityItem {
  id: string;
  title: string;
  points: number; // Positive for earned (+25), negative for redeemed (-100)
  type: ActivityType;
  date: string;
}

export interface WeightEntry {
  date: string;
  weight: number;
}

export interface PresetHabit {
  title: string;
  points: number;
}

export interface RewardItem {
  id: string;
  title: string;
  cost: number;
}

export interface LedgerRecord {
  id: string;
  title: string;
  points: number;
  type: ActivityType;
  created_at: string;
}

export interface HabitRecord {
  id: string;
  title: string;
  points: number;
  is_active: boolean;
}

export interface WeightLogRecord {
  id: string;
  weight_kg: number;
  logged_date: string; // "YYYY-MM-DD"
}
