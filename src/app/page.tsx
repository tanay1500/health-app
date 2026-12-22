"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Gift,
  Scale,
  Trash2,
  ArrowRight,
  Flame,
  Dumbbell,
  X,
} from "lucide-react";
import WeightChart from "@/components/weightChart";
import {
  INITIAL_ACTIVITIES,
  INITIAL_WEIGHTS,
  PRESET_HABITS,
  REWARD_CATALOG,
  WEEKLY_STATUS,
} from "@/data/mockData";
import { ActivityItem, WeightEntry } from "@/types/health";

export default function HomePage() {
  // Core app state (will connect to Supabase later)
  const [activities, setActivities] = useState<ActivityItem[]>(INITIAL_ACTIVITIES);
  const [weights, setWeights] = useState<WeightEntry[]>(INITIAL_WEIGHTS);

  // Modal visibility state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [showWeightModal, setShowWeightModal] = useState(false);

  // Form inputs
  const [customTitle, setCustomTitle] = useState("");
  const [customPoints, setCustomPoints] = useState("20");
  const [weightInput, setWeightInput] = useState("");

  // --- Computed Dashboard Metrics ---
  // Balance is calculated directly from the ledger (bank-statement style)
  const balance = activities.reduce((sum, item) => sum + item.points, 0);

  const totalEarned = activities
    .filter((item) => item.type === "earn")
    .reduce((sum, item) => sum + item.points, 0);

  const workoutsLogged = activities.filter(
    (item) =>
      item.type === "earn" &&
      (item.title.toLowerCase().includes("workout") ||
        item.title.toLowerCase().includes("run") ||
        item.title.toLowerCase().includes("cardio"))
  ).length;

  // Target reward progress bar (pinned to "Skip Leg Day" or "Full Rest Day")
  const targetReward = REWARD_CATALOG[3]; // 200 pts
  const progressPercent = Math.min(100, Math.max(0, (balance / targetReward.cost) * 100));
  const pointsRemaining = Math.max(0, targetReward.cost - balance);

  // Weight calculations
  const latestWeight = weights[weights.length - 1]?.weight ?? 0;
  const firstWeight = weights[0]?.weight ?? latestWeight;
  const weightDelta = Number((latestWeight - firstWeight).toFixed(1));

  // --- Button Handlers ---
  const addActivity = (title: string, points: number) => {
    const newItem: ActivityItem = {
      id: Date.now().toString(),
      title,
      points: Math.abs(points),
      type: "earn",
      date: "Today",
    };
    setActivities([newItem, ...activities]);
    setShowAddModal(false);
    setCustomTitle("");
    setCustomPoints("20");
  };

  const redeemReward = (title: string, cost: number) => {
    if (balance < cost) return;
    const newItem: ActivityItem = {
      id: Date.now().toString(),
      title: `Redeemed: ${title}`,
      points: -Math.abs(cost),
      type: "redeem",
      date: "Today",
    };
    setActivities([newItem, ...activities]);
    setShowRedeemModal(false);
  };

  const deleteActivity = (id: string) => {
    setActivities(activities.filter((item) => item.id !== id));
  };

  const addWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(weightInput);
    if (isNaN(parsed) || parsed <= 0) return;

    const todayLabel = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });

    setWeights([...weights, { date: todayLabel, weight: parsed }]);
    setWeightInput("");
    setShowWeightModal(false);
  };

  return (
    <main className="space-y-5 p-4">
      {/* 1. HEADER & WEEKLY CONSISTENCY STRIP */}
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Health Quest
          </h1>
          <p className="text-xs text-slate-500">Consistency earns freedom</p>
        </div>

        <div className="flex items-center gap-1.5">
          {WEEKLY_STATUS.map((item, idx) => (
            <div key={idx} className="flex flex-col items-center gap-1">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                  item.status === "done"
                    ? "bg-emerald-500 text-white"
                    : item.status === "flex"
                    ? "bg-amber-400 text-white"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {item.day}
              </div>
            </div>
          ))}
        </div>
      </header>

      {/* 2. POINTS BALANCE HERO CARD */}
      <section className="rounded-2xl bg-slate-900 p-5 text-white shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Points Balance
          </span>
          <span className="flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
            <Flame className="h-3.5 w-3.5" /> 5-day streak
          </span>
        </div>

        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-4xl font-extrabold tracking-tight">
            {balance}
          </span>
          <span className="text-sm font-medium text-slate-400">pts</span>
        </div>

        {/* Next Reward Progress Bar */}
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-xs text-slate-300">
            <span>Goal: {targetReward.title}</span>
            <span>
              {pointsRemaining === 0
                ? "Ready to redeem!"
                : `${pointsRemaining} pts to go`}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-700">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-400 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            Add Activity
          </button>
          <button
            onClick={() => setShowRedeemModal(true)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 active:scale-[0.98]"
          >
            <Gift className="h-4 w-4 text-amber-400" />
            Redeem Points
          </button>
        </div>
      </section>

      {/* 3. FITNESS DASHBOARD CARD */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Weight Trend
            </span>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {latestWeight} kg
              </span>
              <span
                className={`text-xs font-semibold ${
                  weightDelta <= 0 ? "text-emerald-600" : "text-rose-500"
                }`}
              >
                {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg (7d)
              </span>
            </div>
          </div>

          <button
            onClick={() => setShowWeightModal(true)}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Scale className="h-3.5 w-3.5" />+ Weight
          </button>
        </div>

        {/* Recharts Graph */}
        <WeightChart data={weights} />

        {/* Mini Supporting Metrics */}
        <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <Dumbbell className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Workouts</p>
              <p className="text-sm font-bold text-slate-900">
                {workoutsLogged} logged
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Earned</p>
              <p className="text-sm font-bold text-slate-900">
                +{totalEarned} pts
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. RECENT ACTIVITY LIST */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Recent Activity</h2>
          <Link
            href="/history"
            className="flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {activities.slice(0, 5).map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between py-2.5"
            >
              <div>
                <p className="text-sm font-medium text-slate-800">
                  {item.title}
                </p>
                <p className="text-xs text-slate-400">{item.date}</p>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`text-sm font-bold ${
                    item.type === "earn"
                      ? "text-emerald-600"
                      : "text-amber-600"
                  }`}
                >
                  {item.points > 0 ? `+${item.points}` : item.points} pts
                </span>
                <button
                  onClick={() => deleteActivity(item.id)}
                  title="Undo entry"
                  className="text-slate-300 transition hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* --- MODAL 1: ADD ACTIVITY --- */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Log Healthy Activity
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mb-2 text-xs font-semibold uppercase text-slate-400">
              Quick Presets
            </p>
            <div className="mb-4 grid grid-cols-1 gap-2">
              {PRESET_HABITS.map((habit) => (
                <button
                  key={habit.title}
                  onClick={() => addActivity(habit.title, habit.points)}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 transition hover:border-emerald-400 hover:bg-emerald-50"
                >
                  <span>{habit.title}</span>
                  <span className="font-bold text-emerald-600">
                    +{habit.points} pts
                  </span>
                </button>
              ))}
            </div>

            <p className="mb-2 text-xs font-semibold uppercase text-slate-400">
              Or Custom Activity
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!customTitle.trim()) return;
                addActivity(customTitle.trim(), Number(customPoints) || 10);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder="e.g. 45 min swim"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
              <input
                type="number"
                min="1"
                value={customPoints}
                onChange={(e) => setCustomPoints(e.target.value)}
                className="w-20 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500"
              >
                Add
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL 2: REDEEM POINTS --- */}
      {showRedeemModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Redeem Rewards
                </h3>
                <p className="text-xs text-slate-500">
                  Available balance: <strong className="text-slate-900">{balance} pts</strong>
                </p>
              </div>
              <button
                onClick={() => setShowRedeemModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2">
              {REWARD_CATALOG.map((reward) => {
                const canAfford = balance >= reward.cost;
                return (
                  <button
                    key={reward.id}
                    disabled={!canAfford}
                    onClick={() => redeemReward(reward.title, reward.cost)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition ${
                      canAfford
                        ? "border-slate-200 hover:border-amber-400 hover:bg-amber-50"
                        : "cursor-not-allowed border-slate-100 bg-slate-50 opacity-50"
                    }`}
                  >
                    <span className="text-sm font-medium text-slate-800">
                      {reward.title}
                    </span>
                    <span className="text-sm font-bold text-amber-600">
                      -{reward.cost} pts
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* --- MODAL 3: LOG WEIGHT --- */}
      {showWeightModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Log Today&apos;s Weight
              </h3>
              <button
                onClick={() => setShowWeightModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={addWeight} className="flex gap-2">
              <input
                type="number"
                step="0.1"
                placeholder="e.g. 74.0"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                autoFocus
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Save
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
