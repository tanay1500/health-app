"use client";

import { useEffect, useState } from "react";
import { Trash2, TrendingUp, TrendingDown, Clock } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import {
  formatClockTime,
  formatGroupDateLabel,
  getLocalDateISO,
} from "@/lib/dateUtils";
import { LedgerRecord } from "@/types/health";

type FilterOption = "all" | "earn" | "redeem";

export default function HistoryPage() {
  const [entries, setEntries] = useState<LedgerRecord[]>([]);
  const [filter, setFilter] = useState<FilterOption>("all");
  const [todayIso, setTodayIso] = useState("");
  const [yesterdayIso, setYesterdayIso] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    setTodayIso(getLocalDateISO(now));
    setYesterdayIso(getLocalDateISO(yesterday));

    async function loadHistory() {
      setLoading(true);
      setErrorMsg(null);

      const { data, error } = await supabase
        .from("point_ledger")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        setErrorMsg(error.message);
      } else {
        setEntries((data as LedgerRecord[]) ?? []);
      }

      setLoading(false);
    }

    loadHistory();
  }, []);

  const deleteEntry = async (id: string) => {
    setErrorMsg(null);
    const { error } = await supabase
      .from("point_ledger")
      .delete()
      .eq("id", id);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setEntries((prev) => prev.filter((item) => item.id !== id));
  };

  // Summary totals across all entries
  const totalEarned = entries
    .filter((item) => item.type === "earn")
    .reduce((sum, item) => sum + item.points, 0);

  const totalRedeemed = entries
    .filter((item) => item.type === "redeem")
    .reduce((sum, item) => sum + Math.abs(item.points), 0);

  const netBalance = totalEarned - totalRedeemed;

  // Apply filter pill
  const filteredEntries = entries.filter((item) => {
    if (filter === "all") return true;
    return item.type === filter;
  });

  // Group filtered entries by date label ("Today", "Yesterday", "Dec 20, 2026")
  const groupedEntries = filteredEntries.reduce<Record<string, LedgerRecord[]>>(
    (groups, entry) => {
      const label = formatGroupDateLabel(
        entry.created_at,
        todayIso,
        yesterdayIso
      );
      if (!groups[label]) {
        groups[label] = [];
      }
      groups[label].push(entry);
      return groups;
    },
    {}
  );

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <p className="text-sm font-medium text-slate-500">
          Loading points history...
        </p>
      </main>
    );
  }

  return (
    <main className="space-y-5 p-4">
      <header className="pt-1">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Points History
        </h1>
        <p className="text-xs text-slate-500">
          Your complete earn &amp; redeem ledger
        </p>
      </header>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          <strong>Database error:</strong> {errorMsg}
        </div>
      )}

      {/* SUMMARY HERO CARD */}
      <section className="rounded-2xl bg-slate-900 p-5 text-white shadow-sm">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
          Net Balance
        </span>
        <div className="mt-1 flex items-baseline gap-1.5">
          <span className="text-3xl font-extrabold tracking-tight">
            {netBalance}
          </span>
          <span className="text-sm font-medium text-slate-400">pts</span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800 pt-4">
          <div className="rounded-xl bg-slate-800/80 p-3">
            <div className="flex items-center gap-1.5 text-xs text-emerald-400">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Earned</span>
            </div>
            <p className="mt-1 text-lg font-bold text-white">
              +{totalEarned} pts
            </p>
          </div>

          <div className="rounded-xl bg-slate-800/80 p-3">
            <div className="flex items-center gap-1.5 text-xs text-amber-400">
              <TrendingDown className="h-3.5 w-3.5" />
              <span>Redeemed</span>
            </div>
            <p className="mt-1 text-lg font-bold text-white">
              -{totalRedeemed} pts
            </p>
          </div>
        </div>
      </section>

      {/* FILTER PILLS */}
      <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-200/70 p-1">
        {(
          [
            { key: "all", label: `All (${entries.length})` },
            { key: "earn", label: "Earned (+)" },
            { key: "redeem", label: "Redeemed (-)" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              filter === tab.key
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* GROUPED LEDGER LIST */}
      {Object.keys(groupedEntries).length === 0 ? (
        <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-600">
            No transactions found
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {filter === "all"
              ? "Log your first activity on the Home tab to start your ledger."
              : `You don't have any ${filter === "earn" ? "earned" : "redeemed"} entries yet.`}
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedEntries).map(([dateLabel, items]) => (
            <section key={dateLabel} className="space-y-2">
              <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                {dateLabel}
              </h2>

              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-4 shadow-xs">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-800">
                        {item.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                        <Clock className="h-3 w-3" />
                        {formatClockTime(item.created_at)}
                      </p>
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
                        onClick={() => deleteEntry(item.id)}
                        title="Delete entry"
                        className="text-slate-300 transition hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
