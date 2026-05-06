"use client";

import { useState, useCallback, useEffect } from "react";
import { Responsive, WidthProvider, Layout } from "react-grid-layout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { api } from "@/lib/api";
import type { Widget, LayoutItem } from "@/types";
import AnalyticsWidget from "./AnalyticsWidget";
import TextGeneratorWidget from "./TextGeneratorWidget";
import ChartWidget from "./ChartWidget";

import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";

const ResponsiveGrid = WidthProvider(Responsive);

const WIDGET_CATALOG = [
  { type: "analytics", label: "Analytics", token_cost: 2, defaultW: 4, defaultH: 3 },
  { type: "text_generator", label: "Text Generator", token_cost: 5, defaultW: 4, defaultH: 4 },
  { type: "chart", label: "Chart", token_cost: 1, defaultW: 6, defaultH: 4 },
];

function renderWidget(
  widget: Widget,
  onAction: (widgetId: string, action: string, payload?: Record<string, unknown>) => Promise<Record<string, unknown>>,
  onRemove: (widgetId: string) => void,
) {
  const props = { widget, onAction, onRemove: () => onRemove(widget.id) };
  switch (widget.widget_type) {
    case "analytics": return <AnalyticsWidget {...props} />;
    case "text_generator": return <TextGeneratorWidget {...props} />;
    case "chart": return <ChartWidget {...props} />;
    default: return <div className="p-4 text-gray-400">Unknown widget type</div>;
  }
}

export default function WidgetGrid() {
  const queryClient = useQueryClient();
  const [showCatalog, setShowCatalog] = useState(false);

  const { data: widgets = [] } = useQuery<Widget[]>({
    queryKey: ["widgets"],
    queryFn: () => api.get("/widgets/").then((r) => r.data),
  });

  const { data: layoutData } = useQuery({
    queryKey: ["layout"],
    queryFn: () => api.get("/widgets/layout").then((r) => r.data),
  });

  const [layouts, setLayouts] = useState<{ lg: Layout[] }>({ lg: [] });

  useEffect(() => {
    if (layoutData?.layout?.length) {
      setLayouts({ lg: layoutData.layout });
    } else if (widgets.length) {
      // Auto-generate initial layout
      const auto: Layout[] = widgets.map((w, i) => ({
        i: w.id,
        x: (i * 4) % 12,
        y: Math.floor(i / 3) * 4,
        w: 4,
        h: 3,
        minW: 2,
        minH: 2,
      }));
      setLayouts({ lg: auto });
    }
  }, [layoutData, widgets]);

  const saveLayoutMutation = useMutation({
    mutationFn: (layout: LayoutItem[]) => api.put("/widgets/layout", { layout }),
  });

  const createWidgetMutation = useMutation({
    mutationFn: (data: { widget_type: string; title: string; token_cost: number }) =>
      api.post("/widgets/", { ...data, config: {} }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["widgets"] });
      setShowCatalog(false);
    },
  });

  const deleteWidgetMutation = useMutation({
    mutationFn: (widgetId: string) => api.delete(`/widgets/${widgetId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["widgets"] }),
  });

  const handleRemove = useCallback(
    (widgetId: string) => deleteWidgetMutation.mutate(widgetId),
    [deleteWidgetMutation]
  );

  const pollJobResult = useCallback(async (jobId: string): Promise<Record<string, unknown>> => {
    const INTERVAL = 600;
    const TIMEOUT = 30_000;
    const deadline = Date.now() + TIMEOUT;
    while (Date.now() < deadline) {
      await new Promise<void>((r) => setTimeout(r, INTERVAL));
      const res = await api.get(`/widgets/jobs/${jobId}`).then((r: { data: Record<string, unknown> }) => r.data);
      if (res.status === "complete") return res.result as Record<string, unknown>;
      if (res.status === "error") throw new Error((res.message as string) ?? "Job failed");
    }
    throw new Error("Job timed out");
  }, []);

  const handleLayoutChange = useCallback(
    (currentLayout: Layout[]) => {
      setLayouts({ lg: currentLayout });
      const mapped: LayoutItem[] = currentLayout.map((l) => ({
        i: l.i, x: l.x, y: l.y, w: l.w, h: l.h,
      }));
      saveLayoutMutation.mutate(mapped);
    },
    [saveLayoutMutation]
  );

  const handleAction = useCallback(
    async (widgetId: string, action: string, payload?: Record<string, unknown>): Promise<Record<string, unknown>> => {
      const { job_id } = await api
        .post("/widgets/action", { widget_id: widgetId, action, payload: payload ?? {} })
        .then((r: { data: { job_id: string } }) => r.data);
      queryClient.invalidateQueries({ queryKey: ["token-balance"] });
      return pollJobResult(job_id);
    },
    [pollJobResult, queryClient]
  );

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-sm text-gray-400 mt-0.5">Drag and resize widgets to customize your layout</p>
        </div>
        <button
          onClick={() => setShowCatalog(true)}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          Add Widget
        </button>
      </div>

      {/* Widget Grid */}
      {widgets.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <div className="w-16 h-16 rounded-2xl bg-dark-700 border border-dark-500 flex items-center justify-center mb-4">
            <Plus className="w-8 h-8 text-gray-500" />
          </div>
          <h3 className="text-lg font-semibold text-gray-300 mb-2">No widgets yet</h3>
          <p className="text-gray-500 text-sm mb-6">Add your first widget to get started</p>
          <button onClick={() => setShowCatalog(true)} className="btn-primary">
            Add Widget
          </button>
        </div>
      ) : (
        <ResponsiveGrid
          className="layout"
          layouts={layouts}
          breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
          cols={{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }}
          rowHeight={80}
          margin={[12, 12]}
          onLayoutChange={handleLayoutChange}
          draggableHandle=".widget-drag-handle"
          resizeHandles={["se"]}
        >
          {widgets.map((widget) => (
            <div key={widget.id} className="widget-container">
              {renderWidget(widget, handleAction, handleRemove)}
            </div>
          ))}
        </ResponsiveGrid>
      )}

      {/* Widget Catalog Modal */}
      {showCatalog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setShowCatalog(false)}
        >
          <div
            className="card w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-white mb-4">Add Widget</h2>
            <div className="space-y-2">
              {WIDGET_CATALOG.map((item) => (
                <button
                  key={item.type}
                  onClick={() =>
                    createWidgetMutation.mutate({
                      widget_type: item.type,
                      title: item.label,
                      token_cost: item.token_cost,
                    })
                  }
                  disabled={createWidgetMutation.isPending}
                  className="w-full flex items-center justify-between p-4 rounded-xl bg-dark-700
                             border border-dark-500 hover:border-accent/40 hover:bg-dark-600
                             transition-all duration-150 text-left"
                >
                  <div>
                    <p className="font-medium text-white">{item.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">Uses {item.token_cost} token{item.token_cost !== 1 ? "s" : ""} per action</p>
                  </div>
                  <span className="text-xs text-accent font-medium">{item.token_cost}T</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
