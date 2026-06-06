"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Plus, Trash2, ExternalLink, ArrowUpRight, ArrowDownRight } from "lucide-react";
import Link from "next/link";

type WatchItem = {
  id: string;
  ticker: string;
  notes: string | null;
  added_at: string;
};

type QuoteMap = Record<string, { price: number; change: number; name: string }>;

export default function WatchlistPage() {
  const supabase = createClient();
  const [items, setItems] = useState<WatchItem[]>([]);
  const [quotes, setQuotes] = useState<QuoteMap>({});
  const [loading, setLoading] = useState(true);
  const [newTicker, setNewTicker] = useState("");
  const [newNotes, setNewNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data } = await supabase
      .from("watchlist")
      .select("*")
      .eq("user_id", user.id)
      .order("added_at", { ascending: false });

    setItems(data ?? []);

    const tickers = (data ?? []).map((d: WatchItem) => d.ticker);
    if (tickers.length > 0) {
      const results = await Promise.allSettled(
        tickers.map(async (t: string) => {
          const res = await fetch(`/api/market/${t}`);
          const d = await res.json();
          return { ticker: t, price: d.quote?.regularMarketPrice ?? 0, change: d.quote?.regularMarketChangePercent ?? 0, name: d.quote?.shortName ?? "" };
        })
      );
      const qMap: QuoteMap = {};
      results.forEach((r) => { if (r.status === "fulfilled") qMap[r.value.ticker] = r.value; });
      setQuotes(qMap);
    }

    setLoading(false);
  }

  async function addToWatchlist() {
    if (!newTicker) return;
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from("watchlist").upsert({
      user_id: user!.id,
      ticker: newTicker.toUpperCase(),
      notes: newNotes || null,
    }, { onConflict: "user_id,ticker" });
    setNewTicker("");
    setNewNotes("");
    setSaving(false);
    load();
  }

  async function removeItem(id: string) {
    await supabase.from("watchlist").delete().eq("id", id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  if (loading) {
    return <div className="p-8 text-gray-500">Loading watchlist…</div>;
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Watchlist</h1>
        <p className="text-gray-400 text-sm mt-1">Stocks you&apos;re tracking</p>
      </div>

      {/* Add form */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 mb-6 flex gap-3">
        <input
          value={newTicker}
          onChange={(e) => setNewTicker(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addToWatchlist()}
          placeholder="Ticker (e.g. NVDA)"
          className="w-32 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500 uppercase"
        />
        <input
          value={newNotes}
          onChange={(e) => setNewNotes(e.target.value)}
          placeholder="Optional notes…"
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white placeholder-gray-500 text-sm focus:outline-none focus:border-emerald-500"
        />
        <button
          onClick={addToWatchlist}
          disabled={saving || !newTicker}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add
        </button>
      </div>

      {/* Watchlist table */}
      {items.length === 0 ? (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-12 text-center">
          <p className="text-gray-500">Your watchlist is empty. Add a ticker above.</p>
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-gray-500 text-xs uppercase tracking-wide">
                <th className="text-left px-6 py-3">Ticker</th>
                <th className="text-left px-4 py-3">Name</th>
                <th className="text-right px-4 py-3">Price</th>
                <th className="text-right px-4 py-3">Change</th>
                <th className="text-left px-4 py-3">Notes</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const q = quotes[item.ticker];
                const up = (q?.change ?? 0) >= 0;
                return (
                  <tr key={item.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                    <td className="px-6 py-4">
                      <Link href={`/findash/stocks/${item.ticker}`} className="font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1">
                        {item.ticker}
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </Link>
                    </td>
                    <td className="px-4 py-4 text-gray-400 text-xs">{q?.name ?? "—"}</td>
                    <td className="text-right px-4 py-4 text-white font-medium">{q ? `$${q.price.toFixed(2)}` : "—"}</td>
                    <td className="text-right px-4 py-4">
                      {q ? (
                        <span className={`flex items-center justify-end gap-1 text-xs font-medium ${up ? "text-emerald-400" : "text-red-400"}`}>
                          {up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                          {up ? "+" : ""}{q.change.toFixed(2)}%
                        </span>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-4 text-gray-500 text-xs">{item.notes ?? ""}</td>
                    <td className="px-6 py-4">
                      <button onClick={() => removeItem(item.id)} className="text-gray-600 hover:text-red-400 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
