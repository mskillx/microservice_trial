"use client";

import { useState } from "react";
import { GripHorizontal, RefreshCw, BarChart2, X } from "lucide-react";
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";
import type { Widget } from "@/types";

interface Props {
  widget: Widget;
  onAction: (widgetId: string, action: string, payload?: Record<string, unknown>) => Promise<Record<string, unknown>>;
  onRemove: () => void;
}


const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-dark-700 border border-dark-500 rounded-xl p-3 text-xs shadow-xl">
      <p className="text-gray-300 font-medium mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.dataKey === "revenue" ? `$${p.value.toLocaleString()}` : `${p.value} users`}
        </p>
      ))}
    </div>
  );
};

interface ChartDataset {
  label: string;
  data: number[];
}

interface BackendChartData {
  labels: string[];
  datasets: ChartDataset[];
}

export default function ChartWidget({ widget, onAction, onRemove }: Props) {
  const [data, setData] = useState<{ month: string; revenue: number; users: number }[] | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    try {
      const result = await onAction(widget.id, "refresh_chart");
      const chartData = (result as { chart_data: BackendChartData }).chart_data;
      const mapped = chartData.labels.map((month, i) => ({
        month,
        revenue: chartData.datasets[0]?.data[i] ?? 0,
        users: chartData.datasets[1]?.data[i] ?? 0,
      }));
      setData(mapped);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="widget-drag-handle flex items-center justify-between px-4 py-3 border-b border-dark-600 cursor-grab active:cursor-grabbing">
        <div className="flex items-center gap-2">
          <GripHorizontal className="w-4 h-4 text-gray-600" />
          <BarChart2 className="w-4 h-4 text-accent" />
          <span className="text-sm font-semibold text-white">{widget.title}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={refresh}
            disabled={loading}
            className="p-1.5 rounded-lg hover:bg-dark-600 text-gray-400 hover:text-white transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={onRemove}
            className="p-1.5 rounded-lg hover:bg-dark-600 text-gray-400 hover:text-red-400 transition-all"
            title="Remove widget"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 p-4">
        {!data ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <BarChart2 className="w-8 h-8 text-gray-600 mb-3" />
            <p className="text-sm text-gray-400">Click refresh to load chart data</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e2e40" />
              <XAxis dataKey="month" tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#6366f1"
                strokeWidth={2}
                fill="url(#colorRevenue)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
