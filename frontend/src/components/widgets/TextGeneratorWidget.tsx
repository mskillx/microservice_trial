"use client";

import { useState } from "react";
import { GripHorizontal, Sparkles, Send, X } from "lucide-react";
import type { Widget } from "@/types";

interface Props {
  widget: Widget;
  onAction: (widgetId: string, action: string, payload?: Record<string, unknown>) => Promise<Record<string, unknown>>;
  onRemove: () => void;
}

export default function TextGeneratorWidget({ widget, onAction, onRemove }: Props) {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    try {
      const res = await onAction(widget.id, "generate", { prompt });
      setResult((res as { text?: string }).text ?? null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="widget-drag-handle flex items-center gap-2 px-4 py-3 border-b border-dark-600 cursor-grab active:cursor-grabbing">
        <GripHorizontal className="w-4 h-4 text-gray-600" />
        <Sparkles className="w-4 h-4 text-accent" />
        <span className="text-sm font-semibold text-white">{widget.title}</span>
        <div className="ml-auto flex items-center gap-1">
          <span className="text-xs text-gray-500">{widget.token_cost}T / gen</span>
          <button
            onClick={onRemove}
            className="p-1.5 rounded-lg hover:bg-dark-600 text-gray-400 hover:text-red-400 transition-all"
            title="Remove widget"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col p-4 gap-3">
        <div className="relative">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Enter your prompt here..."
            rows={3}
            className="w-full bg-dark-700 border border-dark-500 rounded-xl px-4 py-3 text-sm text-white
                       placeholder:text-gray-600 resize-none focus:outline-none focus:border-accent/60 transition-colors"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) generate();
            }}
          />
        </div>

        <button
          onClick={generate}
          disabled={!prompt.trim() || loading}
          className="btn-primary justify-center"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Generate
            </>
          )}
        </button>

        {result && (
          <div className="flex-1 bg-dark-700 border border-dark-500 rounded-xl p-3 text-sm text-gray-200 overflow-auto leading-relaxed">
            {result}
          </div>
        )}
      </div>
    </div>
  );
}
