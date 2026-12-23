"use client";

import { useEffect, useState } from "react";
import {
  Scale,
  Trash2,
  Calendar,
  Award,
  Flame,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import WeightChart from "@/components/weightChart";
import { formatIsoToShortDate, getLocalDateISO } from "@/lib/dateUtils";
import { LedgerRecord, WeightEntry, WeightLogRecord } from "@/types/health";

type TimeRange = "7d" | "30d" | "all";

export default function ProgressPage() {
  const [weightLogs, setWeightLogs] = useState<WeightLogRecord[]>([]);
  const [ledger, setLedger] = useState<LedgerRecord[]>([]);
  const [range, setRange] = useState<TimeRange>("30d");

  const [todayDate, setTodayDate] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Log Weight Modal (supports choosing date for backfilling)
  const [showModal, setShowModal] = useState(false);
  const [weightInput, setWeightInput] = useState("");
  const [dateInput, setDateInput] = useState("");

  useEffect(() => {
    const now = new Date();
    setTodayDate(now);
    setDateInput(getLocalDateISO(now));

    async function loadProgress() {
      setLoading(true);
      setErrorMsg(null);

      const [weightsRes, ledgerRes] = await Promise.all([
        supabase
          .from("weight_logs")
          .select("*")
          .order("logged_date", { ascending: true }),
        supabase
          .from("point_ledger")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      const firstError = weightsRes.error || ledgerRes.error;
      if (firstError) {
        setErrorMsg(firstError.message);
        setLoading(false);
        return;
      }

      setWeightLogs(
        (weightsRes.data ?? []).map((row) => ({
          id: row.id,
          weight_kg: Number(row.weight_kg),
          logged_date: row.logged_date,
        }))
      );
      setLedger((ledgerRes.data as LedgerRecord[]) ?? []);
      setLoading(false);
    }

    loadProgress();
  }, []);

  const saveWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(weightInput);
    if (isNaN(parsed) || parsed <= 0 || !dateInput) return;

    setErrorMsg(null);
    const { error } = await supabase
      .from("weight_logs")
      .upsert(
        { weight_kg: parsed, logged_date: dateInput },
        { onConflict: "logged_date" }
      );

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    const { data } = await supabase
      .from("weight_logs")
      .select("*")
      .order("logged_date", { ascending: true });

    if (data) {
      setWeightLogs(
        data.map((row) => ({
          id: row.id,
          weight_kg: Number(row.weight_kg),
          logged_date: row.logged_date,
        }))
      );
    }

    setWeightInput("");
    setShowModal(false);
  };

  const deleteWeight = async (id: string) => {
    setErrorMsg(null);
    const { error } = await supabase
      .from("weight_logs")
      .delete()
      .eq("id", id);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setWeightLogs((prev) => prev.filter((item) => item.id !== id));
  };

  // Filter weight logs by selected timeframe (7d / 30d / all)
  const filteredWeights = weightLogs.filter((log) => {
    if (range === "all" || !todayDate) return true;
    const days = range === "7d" ? 7 : 30;
    const cutoff = new Date(todayDate);
    cutoff.setDate(todayDate.getDate() - days);
    return log.logged_date >= getLocalDateISO(cutoff);
  });

  // Format for reusable <WeightChart />
  const chartData: WeightEntry[] = filteredWeights.map((log) => ({
    date: formatIsoToShortDate(log.logged_date),
    weight: log.weight_kg,
  }));

  // Weight summary metrics for selected timeframe
  const latestWeight =
    filteredWeights.length > 0
      ? filteredWeights[filteredWeights.length - 1].weight_kg
      : null;
  const startWeight =
    filteredWeights.length > 0 ? filteredWeights[0].weight_kg : null;
  const lowestWeight =
    filteredWeights.length > 0
      ? Math.min(...filteredWeights.map((w) => w.weight_kg))
      : null;
  const delta =
    latestWeight !== null && startWeight !== null && filteredWeights.length >= 2
      ? Number((latestWeight - startWeight).toFixed(1))
      : null;

  // Consistency metrics from point_ledger
  const earnedLogs = ledger.filter((item) => item.type === "earn");
  const activeDaysCount = new Set(
    earnedLogs.map((item) => getLocalDateISO(new Date(item.created_at)))
  ).size;
  const totalEarnedPoints = earnedLogs.reduce(
    (sum, item) => sum + item.points,
    0
  );
  const avgPointsPerActiveDay =
    activeDaysCount > 0 ? Math.round(totalEarnedPoints / activeDaysCount) : 0;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <p className="text-sm font-medium text-slate-500">
          Loading progress data...
        </p>
      </main>
    );
  }

  return (
    <main className="space-y-5 p-4">
      <header className="flex items-center justify-between pt-1">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Progress
          </h1>
          <p className="text-xs text-slate-500">
            Weight trends &amp; consistency stats
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
        >
          <Scale className="h-3.5 w-3.5" />+ Log Weight
        </button>
      </header>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <strong>Database error:</strong> {errorMsg}
        </div>
      )}

      {/* WEIGHT TREND CARD */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Current Weight
            </span>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {latestWeight !== null ? `${latestWeight} kg` : "--"}
              </span>
              {delta !== null && (
                <span
                  className={`text-xs font-semibold ${
                    delta <= 0 ? "text-emerald-600" : "text-rose-500"
                  }`}
                >
                  {delta > 0 ? `+${delta}` : delta} kg
                </span>
              )}
            </div>
          </div>

          {/* Timeframe Switcher */}
          <div className="flex rounded-lg bg-slate-100 p-0.5">
            {(["7d", "30d", "all"] as const).map((option) => (
              <button
                key={option}
                onClick={() => setRange(option)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold uppercase transition ${
                  range === option
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        {chartData.length > 0 ? (
          <WeightChart data={chartData} />
        ) : (
          <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-xs text-slate-500">
            No weigh-ins in this timeframe yet. Tap <strong>+ Log Weight</strong> above to add one.
          </div>
        )}

        {/* Start / Lowest / Total Entries */}
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
          <div className="rounded-xl bg-slate-50 p-2">
            <p className="text-[11px] text-slate-400">Start</p>
            <p className="text-sm font-bold text-slate-800">
              {startWeight !== null ? `${startWeight} kg` : "--"}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-2">
            <p className="text-[11px] text-slate-400">Lowest</p>
            <p className="text-sm font-bold text-emerald-600">
              {lowestWeight !== null ? `${lowestWeight} kg` : "--"}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-2">
            <p className="text-[11px] text-slate-400">Weigh-ins</p>
            <p className="text-sm font-bold text-slate-800">
              {filteredWeights.length}
            </p>
          </div>
        </div>
      </section>

      {/* CONSISTENCY STATS */}
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <Flame className="h-4 w-4" />
          </div>
          <p className="mt-2.5 text-xs text-slate-500">Active Days</p>
          <p className="text-xl font-bold text-slate-900">{activeDaysCount}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <Award className="h-4 w-4" />
          </div>
          <p className="mt-2.5 text-xs text-slate-500">Avg Pts / Active Day</p>
          <p className="text-xl font-bold text-slate-900">
            +{avgPointsPerActiveDay}
          </p>
        </div>
      </section>

      {/* WEIGHT LOG HISTORY LIST */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <h2 className="mb-3 text-sm font-bold text-slate-900">Weigh-in Log</h2>

        {weightLogs.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            Your weigh-in history will appear here once logged.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {[...weightLogs].reverse().map((log, index, reversedList) => {
              const previousEntry = reversedList[index + 1];
              const diff = previousEntry
                ? Number((log.weight_kg - previousEntry.weight_kg).toFixed(1))
                : null;

              return (
                <div
                  key={log.id}
                  className="flex items-center justify-between py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <Calendar className="h-4 w-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-800">
                      {formatIsoToShortDate(log.logged_date)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {diff !== null && (
                      <span
                        className={`text-xs font-semibold ${
                          diff <= 0 ? "text-emerald-600" : "text-rose-500"
                        }`}
                      >
                        {diff > 0 ? `+${diff}` : diff} kg
                      </span>
                    )}
                    <span className="text-sm font-bold text-slate-900">
                      {log.weight_kg} kg
                    </span>
                    <button
                      onClick={() => deleteWeight(log.id)}
                      title="Delete weigh-in"
                      className="text-slate-300 transition hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* LOG WEIGHT MODAL (WITH DATE PICKER) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Log Weight</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveWeight} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">
                  Date
                </label>
                <input
                  type="date"
                  required
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-500">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  placeholder="e.g. 74.0"
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
                  autoFocus
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Save Weigh-in
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
