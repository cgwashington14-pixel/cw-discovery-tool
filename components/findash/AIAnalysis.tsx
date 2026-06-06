"use client";

import { useState } from "react";
import { Sparkles, ChevronDown, ChevronUp, Loader2 } from "lucide-react";

type Props = {
  ticker: string;
  financials: Record<string, unknown> | null;
};

export default function AIAnalysis({ ticker, financials }: Props) {
  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);
  const [question, setQuestion] = useState("");
  const [expanded, setExpanded] = useState(false);

  async function runAnalysis(q?: string) {
    setLoading(true);
    setAnalysis("");
    setExpanded(true);

    const res = await fetch("/api/ai-analysis", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticker, financials, question: q }),
    });

    const data = await res.json();
    setAnalysis(data.analysis ?? data.error ?? "No response.");
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && runAnalysis(question || undefined)}
          placeholder={`Ask anything about ${ticker}… (or leave blank for full analysis)`}
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500"
        />
        <button
          onClick={() => runAnalysis(question || undefined)}
          disabled={loading}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition-colors shrink-0"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {loading ? "Analyzing…" : "Analyze"}
        </button>
      </div>

      {(loading || analysis) && (
        <div className="bg-gray-800 rounded-xl overflow-hidden">
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm text-gray-300 hover:text-white transition-colors"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              Claude Analysis
            </span>
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {expanded && (
            <div className="px-4 pb-4">
              {loading ? (
                <div className="flex items-center gap-2 text-gray-500 text-sm py-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating analysis…
                </div>
              ) : (
                <div className="text-sm text-gray-300 whitespace-pre-wrap leading-relaxed">{analysis}</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
