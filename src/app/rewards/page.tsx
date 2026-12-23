"use client";

import { useEffect, useState } from "react";
import {
  Gift,
  Dumbbell,
  Plus,
  Trash2,
  CheckCircle2,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { HabitRecord, RewardItem } from "@/types/health";

type ActiveTab = "rewards" | "habits";

export default function RewardsPage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("rewards");
  const [balance, setBalance] = useState(0);
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [habits, setHabits] = useState<HabitRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modal & form state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [pointsInput, setPointsInput] = useState("100");

  useEffect(() => {
    async function loadStoreData() {
      setLoading(true);
      setErrorMsg(null);

      const [ledgerRes, rewardsRes, habitsRes] = await Promise.all([
        supabase.from("point_ledger").select("points"),
        supabase
          .from("rewards")
          .select("*")
          .eq("is_active", true)
          .order("cost", { ascending: true }),
        supabase
          .from("habits")
          .select("*")
          .eq("is_active", true)
          .order("points", { ascending: false }),
      ]);

      const firstError =
        ledgerRes.error || rewardsRes.error || habitsRes.error;

      if (firstError) {
        setErrorMsg(firstError.message);
        setLoading(false);
        return;
      }

      const currentBalance = (ledgerRes.data ?? []).reduce(
        (sum, row) => sum + row.points,
        0
      );
      setBalance(currentBalance);
      setRewards((rewardsRes.data as RewardItem[]) ?? []);
      setHabits((habitsRes.data as HabitRecord[]) ?? []);
      setLoading(false);
    }

    loadStoreData();
  }, []);

  const openCreateModal = () => {
    setTitleInput("");
    setPointsInput(activeTab === "rewards" ? "100" : "20");
    setShowCreateModal(true);
  };

  const redeemReward = async (reward: RewardItem) => {
    if (balance < reward.cost) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const { error } = await supabase.from("point_ledger").insert({
      title: `Redeemed: ${reward.title}`,
      points: -Math.abs(reward.cost),
      type: "redeem",
    });

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setBalance((prev) => prev - reward.cost);
    setSuccessMsg(`Redeemed "${reward.title}" for ${reward.cost} pts!`);
  };

  const createItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = titleInput.trim();
    const numericValue = parseInt(pointsInput, 10);
    if (!trimmed || isNaN(numericValue) || numericValue <= 0) return;

    setErrorMsg(null);

    if (activeTab === "rewards") {
      const { data, error } = await supabase
        .from("rewards")
        .insert({ title: trimmed, cost: numericValue })
        .select()
        .single();

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      setRewards((prev) =>
        [...prev, data as RewardItem].sort((a, b) => a.cost - b.cost)
      );
    } else {
      const { data, error } = await supabase
        .from("habits")
        .insert({ title: trimmed, points: numericValue })
        .select()
        .single();

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      setHabits((prev) =>
        [...prev, data as HabitRecord].sort((a, b) => b.points - a.points)
      );
    }

    setShowCreateModal(false);
  };

  // Soft-delete: marks is_active = false instead of permanently erasing
  const archiveReward = async (id: string) => {
    setErrorMsg(null);
    const { error } = await supabase
      .from("rewards")
      .update({ is_active: false })
      .eq("id", id);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setRewards((prev) => prev.filter((item) => item.id !== id));
  };

  const archiveHabit = async (id: string) => {
    setErrorMsg(null);
    const { error } = await supabase
      .from("habits")
      .update({ is_active: false })
      .eq("id", id);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setHabits((prev) => prev.filter((item) => item.id !== id));
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <p className="text-sm font-medium text-slate-500">
          Loading rewards &amp; habits...
        </p>
      </main>
    );
  }

  return (
    <main className="space-y-5 p-4">
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Rewards &amp; Rules
          </h1>
          <p className="text-xs text-slate-500">
            Spend points or customize your presets
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
        >
          <Plus className="h-3.5 w-3.5" />
          New {activeTab === "rewards" ? "Reward" : "Habit"}
        </button>
      </header>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <strong>Database error:</strong> {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {successMsg}
          </span>
          <button onClick={() => setSuccessMsg(null)}>
            <X className="h-4 w-4 text-emerald-600" />
          </button>
        </div>
      )}

      {/* AVAILABLE BALANCE BANNER */}
      <section className="flex items-center justify-between rounded-2xl bg-slate-900 p-4 text-white shadow-sm">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Available to Spend
          </span>
          <div className="mt-0.5 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold">{balance}</span>
            <span className="text-xs font-medium text-slate-400">pts</span>
          </div>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400">
          <Gift className="h-6 w-6" />
        </div>
      </section>

      {/* INNER TAB SWITCHER */}
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-200/70 p-1">
        <button
          onClick={() => setActiveTab("rewards")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            activeTab === "rewards"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <Gift className="h-3.5 w-3.5" />
          Rewards ({rewards.length})
        </button>
        <button
          onClick={() => setActiveTab("habits")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
            activeTab === "habits"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <Dumbbell className="h-3.5 w-3.5" />
          Habit Presets ({habits.length})
        </button>
      </div>

      {/* TAB 1: REWARDS CATALOG */}
      {activeTab === "rewards" && (
        <div className="space-y-3">
          {rewards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
              No rewards yet. Tap <strong>+ New Reward</strong> to add your first treat.
            </div>
          ) : (
            rewards.map((reward) => {
              const canAfford = balance >= reward.cost;
              const pct = Math.min(100, Math.max(0, (balance / reward.cost) * 100));

              return (
                <div
                  key={reward.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {reward.title}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-amber-600">
                        {reward.cost} pts
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        disabled={!canAfford}
                        onClick={() => redeemReward(reward)}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                          canAfford
                            ? "bg-amber-500 text-white hover:bg-amber-400 active:scale-[0.98]"
                            : "cursor-not-allowed bg-slate-100 text-slate-400"
                        }`}
                      >
                        {canAfford ? "Redeem" : `Need ${reward.cost - balance}`}
                      </button>
                      <button
                        onClick={() => archiveReward(reward.id)}
                        title="Remove reward"
                        className="p-1 text-slate-300 transition hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Mini progress bar toward this reward */}
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        canAfford ? "bg-emerald-500" : "bg-amber-400"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: HABIT PRESETS */}
      {activeTab === "habits" && (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-4 shadow-xs">
          {habits.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              No habit presets yet. Tap <strong>+ New Habit</strong> to create one.
            </p>
          ) : (
            habits.map((habit) => (
              <div
                key={habit.id}
                className="flex items-center justify-between py-3.5"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    {habit.title}
                  </p>
                  <p className="text-xs text-slate-400">
                    Shown in Home Quick Presets
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    +{habit.points} pts
                  </span>
                  <button
                    onClick={() => archiveHabit(habit.id)}
                    title="Remove habit preset"
                    className="text-slate-300 transition hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* CREATE NEW REWARD / HABIT MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Add New {activeTab === "rewards" ? "Reward" : "Habit Preset"}
              </h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={createItem} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">
                  Name
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    activeTab === "rewards"
                      ? "e.g. Movie Night + Popcorn"
                      : "e.g. 20 Min Stretching"
                  }
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">
                  {activeTab === "rewards" ? "Point Cost" : "Points Earned"}
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={pointsInput}
                  onChange={(e) => setPointsInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Save {activeTab === "rewards" ? "Reward" : "Habit"}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
