"use client";

import { useState } from "react";
import { GripHorizontal, RefreshCw, TrendingUp, Users, DollarSign, X } from "lucide-react";
import type { Widget } from "@/types";

interface Props {
  widget: Widget;
  onAction: (widgetId: string, action: string, payload?: Record<string, unknown>) => Promise<Record<string, unknown>>;
  onRemove: () => void;
}

interface AnalyticsData {
  visits: number;
  conversions: number;
  revenue: number;
}

export default function AnalyticsWidget({ widget, onAction, onRemove }: Props) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    try {
      const result = await onAction(widget.id, "refresh");
      const d = (result as { data: { visits: number; conversions: number; revenue: number } }).data;
      setData({ visits: d.visits, conversions: parseFloat(d.conversions.toFixed(1)), revenue: d.revenue });
    } finally {
      setLoading(false);
    }
  };

  const stats = data
    ? [
        { label: "Visits", value: data.visits.toLocaleString(), icon: Users, color: "text-blue-400" },
        { label: "Conversion", value: `${data.conversions}%`, icon: TrendingUp, color: "text-green-400" },
        { label: "Revenue", value: `$${data.revenue.toLocaleString()}`, icon: DollarSign, color: "text-yellow-400" },
      ]
    : null;

  return (
    <div className="flex flex-col h-full">
      <div className="widget-drag-handle flex items-center justify-between px-4 py-3 border-b border-dark-600 cursor-grab active:cursor-grabbing">
        <div className="flex items-center gap-2">
          <GripHorizontal className="w-4 h-4 text-gray-600" />
          <span className="text-sm font-semibold text-white">{widget.title}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={refresh}
            disabled={loading}
            className="p-1.5 rounded-lg hover:bg-dark-600 text-gray-400 hover:text-white transition-all"
            title={`Refresh (costs ${widget.token_cost} token${widget.token_cost !== 1 ? "s" : ""})`}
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
            <TrendingUp className="w-8 h-8 text-gray-600 mb-3" />
            <p className="text-sm text-gray-400">Click refresh to load analytics</p>
            <p className="text-xs text-gray-600 mt-1">{widget.token_cost} token{widget.token_cost !== 1 ? "s" : ""} per refresh</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3 h-full items-center">
            {stats!.map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="text-center p-3 rounded-xl bg-dark-700 border border-dark-600">
                <Icon className={`w-5 h-5 ${color} mx-auto mb-2`} />
                <p className="text-lg font-bold text-white">{value}</p>
                <p className="text-xs text-gray-400">{label}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
