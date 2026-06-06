"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Plus, Trash2, TrendingUp, TrendingDown } from "lucide-react";

type Holding = {
  id: string;
  ticker: string;
  shares: number;
  avg_cost: number;
  portfolio_id: string;
};

type Portfolio = {
  id: string;
  name: string;
  holdings: Holding[];
};

type QuoteMap = Record<string, { price: number; change: number }>;

export default function PortfolioPage() {
  const supabase = createClient();
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [quotes, setQuotes] = useState<QuoteMap>({});
  const [loading, setLoading] = useState(true);
  const [addingTicker, setAddingTicker] = useState("");
  const [addingShares, setAddingShares] = useState("");
  const [addingCost, setAddingCost] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadPortfolios();
  }, []);

  async function loadPortfolios() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    let { data: pData } = await supabase
      .from("portfolios")
      .select("*, holdings(*)")
      .eq("user_id", user.id);

    // Create default portfolio if none
    if (!pData || pData.length === 0) {
      const { data: newP } = await supabase
        .from("portfolios")
        .insert({ user_id: user.id, name: "My Portfolio" })
        .select("*, holdings(*)")
        .single();
      pData = newP ? [newP] : [];
    }

    setPortfolios(pData ?? []);

    // Fetch quotes for all unique tickers
    const tickers = [...new Set((pData ?? []).flatMap((p) => p.holdings.map((h: Holding) => h.ticker)))];
    if (tickers.length > 0) {
      const quoteResults = await Promise.allSettled(
        tickers.map(async (t) => {
          const res = await fetch(`/api/market/${t}`);
          const data = await res.json();
          return { ticker: t, price: data.quote?.regularMarketPrice ?? 0, change: data.quote?.regularMarketChangePercent ?? 0 };
        })
      );
      const qMap: QuoteMap = {};
      quoteResults.forEach((r) => {
        if (r.status === "fulfilled") qMap[r.value.ticker] = r.value;
      });
      setQuotes(qMap);
    }
    setLoading(false);
  }

  async function addHolding(portfolioId: string) {
    if (!addingTicker || !addingShares || !addingCost) return;
    setSaving(true);
    await supabase.from("holdings").insert({
      portfolio_id: portfolioId,
      ticker: addingTicker.toUpperCase(),
      shares: parseFloat(addingShares),
      avg_cost: parseFloat(addingCost),
    });
    setAddingTicker("");
    setAddingShares("");
    setAddingCost("");
    setSaving(false);
    loadPortfolios();
  }

  async function removeHolding(id: string) {
    await supabase.from("holdings").delete().eq("id", id);
    loadPortfolios();
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="text-gray-500">Loading portfolio…</div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Portfolio</h1>
        <p className="text-gray-400 text-sm mt-1">Track your holdings and P&amp;L</p>
      </div>

      {portfolios.map((portfolio) => {
        const totalValue = portfolio.holdings.reduce((acc, h) => {
          const price = quotes[h.ticker]?.price ?? h.avg_cost;
          return acc + h.shares * price;
        }, 0);
        const totalCost = portfolio.holdings.reduce((acc, h) => acc + h.shares * h.avg_cost, 0);
        const pnl = totalValue - totalCost;
        const pnlPct = totalCost > 0 ? (pnl / totalCost) * 100 : 0;

        return (
          <div key={portfolio.id} className="bg-gray-900 border border-gray-800 rounded-xl mb-6">
            <div className="p-6 border-b border-gray-800 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold text-white">{portfolio.name}</h2>
                <p className="text-2xl font-bold text-white mt-1">${totalValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              </div>
              <div className={`flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full ${pnl >= 0 ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}>
                {pnl >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                {pnl >= 0 ? "+" : ""}${Math.abs(pnl).toFixed(2)} ({pnlPct.toFixed(2)}%)
              </div>
            </div>

            {/* Holdings table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800 text-gray-500 text-xs uppercase tracking-wide">
                    <th className="text-left px-6 py-3">Ticker</th>
                    <th className="text-right px-4 py-3">Shares</th>
                    <th className="text-right px-4 py-3">Avg Cost</th>
                    <th className="text-right px-4 py-3">Current</th>
                    <th className="text-right px-4 py-3">Value</th>
                    <th className="text-right px-4 py-3">P&amp;L</th>
                    <th className="text-right px-6 py-3">Change</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {portfolio.holdings.map((h) => {
                    const currentPrice = quotes[h.ticker]?.price ?? h.avg_cost;
                    const change = quotes[h.ticker]?.change ?? 0;
                    const value = h.shares * currentPrice;
                    const gain = value - h.shares * h.avg_cost;
                    const gainPct = ((currentPrice - h.avg_cost) / h.avg_cost) * 100;
                    return (
                      <tr key={h.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                        <td className="px-6 py-4">
                          <a href={`/findash/stocks/${h.ticker}`} className="font-bold text-emerald-400 hover:text-emerald-300">
                            {h.ticker}
                          </a>
                        </td>
                        <td className="text-right px-4 py-4 text-gray-300">{h.shares}</td>
                        <td className="text-right px-4 py-4 text-gray-300">${h.avg_cost.toFixed(2)}</td>
                        <td className="text-right px-4 py-4 text-white font-medium">${currentPrice.toFixed(2)}</td>
                        <td className="text-right px-4 py-4 text-white">${value.toFixed(2)}</td>
                        <td className={`text-right px-4 py-4 font-medium ${gain >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                          {gain >= 0 ? "+" : ""}${gain.toFixed(2)} ({gainPct.toFixed(1)}%)
                        </td>
                        <td className={`text-right px-6 py-4 text-xs font-medium ${change >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                          {change >= 0 ? "+" : ""}{change.toFixed(2)}%
                        </td>
                        <td className="px-4 py-4">
                          <button onClick={() => removeHolding(h.id)} className="text-gray-600 hover:text-red-400 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {/* Add row */}
                  <tr className="bg-gray-800/20">
                    <td className="px-6 py-3">
                      <input
                        value={addingTicker}
                        onChange={(e) => setAddingTicker(e.target.value)}
                        placeholder="AAPL"
                        className="w-20 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none focus:border-emerald-500 uppercase"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        value={addingShares}
                        onChange={(e) => setAddingShares(e.target.value)}
                        placeholder="10"
                        type="number"
                        className="w-20 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none focus:border-emerald-500 text-right"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <input
                        value={addingCost}
                        onChange={(e) => setAddingCost(e.target.value)}
                        placeholder="150.00"
                        type="number"
                        className="w-24 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none focus:border-emerald-500 text-right"
                      />
                    </td>
                    <td colSpan={4}></td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => addHolding(portfolio.id)}
                        disabled={saving}
                        className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded p-1 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}
