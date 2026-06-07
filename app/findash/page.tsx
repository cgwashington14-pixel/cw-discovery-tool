import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { ArrowUpRight, ArrowDownRight, Plus, Search } from "lucide-react";

const MARKET_TICKERS = ["AAPL", "MSFT", "GOOGL", "AMZN", "NVDA", "TSLA", "META", "BRK-B"];

async function fetchQuotes(tickers: string[]) {
  const results = await Promise.allSettled(
    tickers.map(async (ticker) => {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3002")}/api/market/${ticker}`,
        { cache: "no-store" }
      );
      if (!res.ok) return null;
      const data = await res.json();
      return { ticker, quote: data.quote };
    })
  );
  return results
    .filter((r) => r.status === "fulfilled" && r.value)
    .map((r) => (r as PromiseFulfilledResult<{ ticker: string; quote: Record<string, unknown> }>).value);
}

export default async function FindashDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: portfolios } = await supabase
    .from("portfolios")
    .select("*, holdings(*)")
    .eq("user_id", user!.id);

  const { data: watchlist } = await supabase
    .from("watchlist")
    .select("ticker")
    .eq("user_id", user!.id)
    .limit(5);

  const quotes = await fetchQuotes(MARKET_TICKERS);

  const holdingCount = portfolios?.reduce((acc, p) => acc + (p.holdings?.length ?? 0), 0) ?? 0;
  const watchlistCount = watchlist?.length ?? 0;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-gray-400 text-sm mt-1">Market overview & your portfolio snapshot</p>
        </div>
        <Link
          href="/findash/portfolio"
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium px-4 py-2.5 rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add holding
        </Link>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Portfolios</p>
          <p className="text-3xl font-bold text-white">{portfolios?.length ?? 0}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Holdings</p>
          <p className="text-3xl font-bold text-white">{holdingCount}</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Watchlist</p>
          <p className="text-3xl font-bold text-white">{watchlistCount}</p>
        </div>
      </div>

      {/* Stock lookup */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide mb-4">Look up a stock</h2>
        <StockSearch />
      </div>

      {/* Market snapshot */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wide mb-4">Market Snapshot</h2>
        {quotes.length === 0 ? (
          <p className="text-gray-500 text-sm">Set NEXT_PUBLIC_APP_URL to enable live quotes.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quotes.map(({ ticker, quote }) => {
              const price = (quote as Record<string, number>).regularMarketPrice;
              const change = (quote as Record<string, number>).regularMarketChangePercent;
              const up = change >= 0;
              return (
                <Link
                  key={ticker}
                  href={`/findash/stocks/${ticker}`}
                  className="bg-gray-800 hover:bg-gray-750 rounded-lg p-3 transition-colors group"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-white text-sm">{ticker}</span>
                    {up ? (
                      <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5 text-red-400" />
                    )}
                  </div>
                  <p className="text-lg font-semibold text-white">${price?.toFixed(2)}</p>
                  <p className={`text-xs font-medium ${up ? "text-emerald-400" : "text-red-400"}`}>
                    {up ? "+" : ""}{change?.toFixed(2)}%
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function StockSearch() {
  return (
    <form action="/findash/stocks" method="get" className="flex gap-3">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
        <input
          name="ticker"
          type="text"
          placeholder="Enter ticker symbol (e.g. AAPL)"
          className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 text-sm"
        />
      </div>
      <button
        type="submit"
        className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
      >
        Analyze
      </button>
    </form>
  );
}
