"use client";

import { useEffect, useState } from "react";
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
import { supabase } from "@/lib/supabaseClient";
import WeightChart from "@/components/weightChart";
import {
  ActivityItem,
  PresetHabit,
  RewardItem,
  WeightEntry,
} from "@/types/health";

// Extends ActivityItem locally so we also keep the exact timestamp for weekly dots
interface LedgerEntry extends ActivityItem {
  createdAt: string;
}

// Formats today's local date as YYYY-MM-DD (avoids timezone shifts)
function getLocalDateISO(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Turns "2026-12-22" into "Dec 22" for the weight chart
function formatShortDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// Turns a database timestamp into "Today", "Yesterday", or "Dec 22"
function formatActivityDate(timestamp: string) {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// Builds the M T W T F S S dots from real point_ledger entries for this week
function getWeeklyDots(activities: LedgerEntry[], now: Date | null) {
  const dayLabels = ["M", "T", "W", "T", "F", "S", "S"];
  if (!now) {
    return dayLabels.map((day) => ({ day, status: "empty" as const }));
  }

  const dayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);

  return dayLabels.map((label, index) => {
    const target = new Date(monday);
    target.setDate(monday.getDate() + index);
    const targetIso = getLocalDateISO(target);

    const dayLogs = activities.filter(
      (item) => getLocalDateISO(new Date(item.createdAt)) === targetIso
    );

    if (dayLogs.some((item) => item.type === "redeem")) {
      return { day: label, status: "flex" as const };
    }
    if (dayLogs.some((item) => item.type === "earn")) {
      return { day: label, status: "done" as const };
    }
    return { day: label, status: "empty" as const };
  });
}

export default function HomePage() {
  // Live database state
  const [activities, setActivities] = useState<LedgerEntry[]>([]);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [habits, setHabits] = useState<PresetHabit[]>([]);
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [today, setToday] = useState<Date | null>(null);


  // Loading & error UI state
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modal visibility state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [showWeightModal, setShowWeightModal] = useState(false);

  // Form inputs
  const [customTitle, setCustomTitle] = useState("");
  const [customPoints, setCustomPoints] = useState("20");
  const [weightInput, setWeightInput] = useState("");

  // Runs once when the page opens to fetch all 4 tables in parallel
  useEffect(() => {
    async function loadDashboardData() {
      
      setLoading(true);
      setErrorMsg(null);

      const [ledgerRes, weightsRes, habitsRes, rewardsRes] = await Promise.all([
        supabase
          .from("point_ledger")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("weight_logs")
          .select("*")
          .order("logged_date", { ascending: true }),
        supabase
          .from("habits")
          .select("*")
          .eq("is_active", true)
          .order("points", { ascending: false }),
        supabase
          .from("rewards")
          .select("*")
          .eq("is_active", true)
          .order("cost", { ascending: true }),
      ]);

      const firstError =
        ledgerRes.error ||
        weightsRes.error ||
        habitsRes.error ||
        rewardsRes.error;

      if (firstError) {
        setErrorMsg(firstError.message);
        setLoading(false);
        return;
      }

      setActivities(
        (ledgerRes.data ?? []).map((row) => ({
          id: row.id,
          title: row.title,
          points: row.points,
          type: row.type,
          date: formatActivityDate(row.created_at),
          createdAt: row.created_at,
        }))
      );

      setWeights(
        (weightsRes.data ?? []).map((row) => ({
          date: formatShortDate(row.logged_date),
          weight: Number(row.weight_kg),
        }))
      );

      setHabits(
        (habitsRes.data ?? []).map((row) => ({
          title: row.title,
          points: row.points,
        }))
      );

      setRewards(
        (rewardsRes.data ?? []).map((row) => ({
          id: row.id,
          title: row.title,
          cost: row.cost,
        }))
      );

      setToday(new Date());
      setLoading(false);
    }

    loadDashboardData();
  }, []);

  // --- Computed Dashboard Metrics ---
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

  const weeklyStatus = getWeeklyDots(activities,today);
  const activeDaysThisWeek = weeklyStatus.filter(
    (d) => d.status !== "empty"
  ).length;

  // Pick the highest-cost reward (or a safe fallback while loading) as the goal bar
  const targetReward = rewards[rewards.length - 1] ?? {
    id: "fallback",
    title: "Next Reward",
    cost: 200,
  };
  const progressPercent = Math.min(
    100,
    Math.max(0, (balance / targetReward.cost) * 100)
  );
  const pointsRemaining = Math.max(0, targetReward.cost - balance);

  const latestWeight =
    weights.length > 0 ? weights[weights.length - 1].weight : null;
  const weightDelta =
    weights.length >= 2
      ? Number(
          (weights[weights.length - 1].weight - weights[0].weight).toFixed(1)
        )
      : null;

  // --- Database Write Handlers ---
  const addActivity = async (title: string, points: number) => {
    setErrorMsg(null);
    const { data, error } = await supabase
      .from("point_ledger")
      .insert({
        title,
        points: Math.abs(points),
        type: "earn",
      })
      .select()
      .single();

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    const newItem: LedgerEntry = {
      id: data.id,
      title: data.title,
      points: data.points,
      type: data.type,
      date: formatActivityDate(data.created_at),
      createdAt: data.created_at,
    };

    setActivities([newItem, ...activities]);
    setShowAddModal(false);
    setCustomTitle("");
    setCustomPoints("20");
  };

  const redeemReward = async (title: string, cost: number) => {
    if (balance < cost) return;
    setErrorMsg(null);

    const { data, error } = await supabase
      .from("point_ledger")
      .insert({
        title: `Redeemed: ${title}`,
        points: -Math.abs(cost),
        type: "redeem",
      })
      .select()
      .single();

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    const newItem: LedgerEntry = {
      id: data.id,
      title: data.title,
      points: data.points,
      type: data.type,
      date: formatActivityDate(data.created_at),
      createdAt: data.created_at,
    };

    setActivities([newItem, ...activities]);
    setShowRedeemModal(false);
  };

  const deleteActivity = async (id: string) => {
    setErrorMsg(null);
    const { error } = await supabase
      .from("point_ledger")
      .delete()
      .eq("id", id);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setActivities(activities.filter((item) => item.id !== id));
  };

  const addWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(weightInput);
    if (isNaN(parsed) || parsed <= 0) return;

    setErrorMsg(null);
    // "upsert" inserts today's weight, or updates it if you already weighed in today
    const { error } = await supabase
      .from("weight_logs")
      .upsert(
        { weight_kg: parsed, logged_date: getLocalDateISO() },
        { onConflict: "logged_date" }
      );

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    // Re-fetch weight logs so dates stay sorted cleanly
    const { data } = await supabase
      .from("weight_logs")
      .select("*")
      .order("logged_date", { ascending: true });

    if (data) {
      setWeights(
        data.map((row) => ({
          date: formatShortDate(row.logged_date),
          weight: Number(row.weight_kg),
        }))
      );
    }

    setWeightInput("");
    setShowWeightModal(false);
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <p className="text-sm font-medium text-slate-500">
          Loading your Health Quest...
        </p>
      </main>
    );
  }

  return (
    <main className="space-y-5 p-4">
      {/* Error Banner (helps debug API key or database issues immediately) */}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <strong>Database error:</strong> {errorMsg}
        </div>
      )}

      {/* 1. HEADER & WEEKLY CONSISTENCY STRIP */}
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Health Quest
          </h1>
          <p className="text-xs text-slate-500">Consistency earns freedom</p>
        </div>

        <div className="flex items-center gap-1.5">
          {weeklyStatus.map((item, idx) => (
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
            <Flame className="h-3.5 w-3.5" /> {activeDaysThisWeek}/7 days this week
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
                {latestWeight !== null ? `${latestWeight} kg` : "--"}
              </span>
              {weightDelta !== null && (
                <span
                  className={`text-xs font-semibold ${
                    weightDelta <= 0 ? "text-emerald-600" : "text-rose-500"
                  }`}
                >
                  {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg total
                </span>
              )}
            </div>
          </div>

          <button
            onClick={() => setShowWeightModal(true)}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <Scale className="h-3.5 w-3.5" />+ Weight
          </button>
        </div>

        {/* Recharts Graph or Empty State */}
        {weights.length > 0 ? (
          <WeightChart data={weights} />
        ) : (
          <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-xs text-slate-500">
            Log your first weigh-in to start plotting your Weight vs. Time graph.
          </div>
        )}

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

        {activities.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            No activities logged yet. Tap <strong>+ Add Activity</strong> to earn your first points!
          </p>
        ) : (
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
        )}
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
              {habits.map((habit) => (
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
                  Available balance:{" "}
                  <strong className="text-slate-900">{balance} pts</strong>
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
              {rewards.map((reward) => {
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
