import { ActivityItem, PresetHabit, RewardItem, WeightEntry } from "@/types/health";

export const INITIAL_ACTIVITIES: ActivityItem[] = [
  { id: "1", title: "Upper Body Workout", points: 25, type: "earn", date: "Today" },
  { id: "2", title: "10,000 Steps", points: 15, type: "earn", date: "Today" },
  { id: "3", title: "Cheat Meal (Pizza)", points: -100, type: "redeem", date: "Yesterday" },
  { id: "4", title: "Clean Eating Day", points: 20, type: "earn", date: "Yesterday" },
  { id: "5", title: "Morning Run (5km)", points: 30, type: "earn", date: "Dec 20" },
  { id: "6", title: "Hit Protein Goal", points: 15, type: "earn", date: "Dec 20" },
  { id: "7", title: "Leg Day Workout", points: 30, type: "earn", date: "Dec 19" },
  { id: "8", title: "Clean Eating Day", points: 20, type: "earn", date: "Dec 19" },
  { id: "9", title: "Full Body Workout", points: 25, type: "earn", date: "Dec 18" },
  { id: "10", title: "10,000 Steps", points: 15, type: "earn", date: "Dec 18" },
  { id: "11", title: "Hit Weekly Goal Bonus", points: 50, type: "earn", date: "Dec 17" },
];

export const INITIAL_WEIGHTS: WeightEntry[] = [
  { date: "Dec 16", weight: 75.0 },
  { date: "Dec 17", weight: 74.8 },
  { date: "Dec 18", weight: 75.1 },
  { date: "Dec 19", weight: 74.6 },
  { date: "Dec 20", weight: 74.5 },
  { date: "Dec 21", weight: 74.3 },
  { date: "Dec 22", weight: 74.2 },
];

export const PRESET_HABITS: PresetHabit[] = [
  { title: "Workout Completed", points: 25 },
  { title: "10,000 Steps", points: 15 },
  { title: "Clean Eating Day", points: 20 },
  { title: "Hit Protein Goal", points: 15 },
  { title: "30 Min Cardio", points: 20 },
];

export const REWARD_CATALOG: RewardItem[] = [
  { id: "r1", title: "Guilt-Free Dessert", cost: 60 },
  { id: "r2", title: "Cheat Meal", cost: 100 },
  { id: "r3", title: "Skip Leg Day", cost: 150 },
  { id: "r4", title: "Full Rest & Couch Day", cost: 200 },
];

// "done" = green dot, "flex" = amber dot (redeemed day), "empty" = gray dot
export const WEEKLY_STATUS = [
  { day: "M", status: "done" },
  { day: "T", status: "done" },
  { day: "W", status: "flex" },
  { day: "T", status: "done" },
  { day: "F", status: "done" },
  { day: "S", status: "empty" },
  { day: "S", status: "empty" },
] as const;
