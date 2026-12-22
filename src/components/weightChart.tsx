"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { WeightEntry } from "@/types/health";

interface WeightChartProps {
  data: WeightEntry[];
}

export default function WeightChart({ data }: WeightChartProps) {
  // Calculate a rolling moving average to smooth out daily water-weight spikes
  const chartData = data.map((entry, index) => {
    const start = Math.max(0, index - 6); // Up to 7-day window
    const windowSlice = data.slice(start, index + 1);
    const avg =
      windowSlice.reduce((sum, item) => sum + item.weight, 0) /
      windowSlice.length;

    return {
      date: entry.date,
      weight: entry.weight,
      trend: Number(avg.toFixed(1)),
    };
  });

  return (
    <div className="h-44 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={["dataMin - 0.5", "dataMax + 0.5"]}
            tick={{ fontSize: 11, fill: "#64748b" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value) => `${value} kg`}
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              fontSize: "12px",
            }}
          />
          {/* Daily weight line */}
          <Line
            type="monotone"
            dataKey="weight"
            name="Daily Weight"
            stroke="#94a3b8"
            strokeWidth={1.5}
            dot={{ r: 3, fill: "#64748b" }}
          />
          {/* Smooth trend average line */}
          <Line
            type="monotone"
            dataKey="trend"
            name="7-Day Trend"
            stroke="#10b981"
            strokeWidth={2.5}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
