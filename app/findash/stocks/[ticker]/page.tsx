import { notFound } from "next/navigation";
import StockCharts from "@/components/findash/StockCharts";
import AIAnalysis from "@/components/findash/AIAnalysis";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

async function getStockData(ticker: string) {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3002");
  const [marketRes, financialsRes] = await Promise.all([
    fetch(`${base}/api/market/${ticker}`, { cache: "no-store" }),
    fetch(`${base}/api/financials/${ticker}`, { cache: "no-store" }),
  ]);

  if (!marketRes.ok) return null;

  const market = await marketRes.json();
  const financials = financialsRes.ok ? await financialsRes.json() : null;
  return { ...market, financials };
}

type PageProps = { params: Promise<{ ticker: string }>; searchParams: Promise<{ ticker?: string }> };

export default async function StockPage({ params, searchParams }: PageProps) {
  const { ticker: paramTicker } = await params;
  const { ticker: queryTicker } = await searchParams;
  const ticker = (paramTicker ?? queryTicker ?? "").toUpperCase();

  if (!ticker) notFound();

  const data = await getStockData(ticker);
  if (!data || data.error) notFound();

  const { quote, historical, financials } = data;
  const up = (quote.regularMarketChangePercent ?? 0) >= 0;

  const keyStats = [
    { label: "Market Cap", value: quote.marketCap ? `$${(quote.marketCap / 1e9).toFixed(2)}B` : "—" },
    { label: "P/E Ratio", value: quote.trailingPE?.toFixed(2) ?? "—" },
    { label: "52W High", value: quote.fiftyTwoWeekHigh ? `$${quote.fiftyTwoWeekHigh.toFixed(2)}` : "—" },
    { label: "52W Low", value: quote.fiftyTwoWeekLow ? `$${quote.fiftyTwoWeekLow.toFixed(2)}` : "—" },
    { label: "Volume", value: quote.regularMarketVolume ? (quote.regularMarketVolume / 1e6).toFixed(1) + "M" : "—" },
    { label: "Avg Volume", value: quote.averageDailyVolume3Month ? (quote.averageDailyVolume3Month / 1e6).toFixed(1) + "M" : "—" },
    { label: "Dividend Yield", value: quote.dividendYield ? (quote.dividendYield * 100).toFixed(2) + "%" : "—" },
    { label: "Beta", value: financials?.defaultKeyStatistics?.beta?.toFixed(2) ?? "—" },
  ];

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">{ticker}</h1>
            <p className="text-gray-400 text-sm mt-1">{quote.longName ?? quote.shortName ?? ""}</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-white">${quote.regularMarketPrice?.toFixed(2)}</p>
            <div className={`flex items-center justify-end gap-1 mt-1 ${up ? "text-emerald-400" : "text-red-400"}`}>
              {up ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
              <span className="font-medium">
                {up ? "+" : ""}{quote.regularMarketChange?.toFixed(2)} ({up ? "+" : ""}{quote.regularMarketChangePercent?.toFixed(2)}%)
              </span>
            </div>
          </div>
        </div>

        {financials?.summaryProfile?.longBusinessSummary && (
          <p className="text-gray-400 text-sm mt-4 leading-relaxed line-clamp-3">
            {financials.summaryProfile.longBusinessSummary}
          </p>
        )}
      </div>

      {/* Chart */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Price History (1Y)</h2>
        <StockCharts historical={historical} ticker={ticker} />
      </div>

      {/* Key stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        {keyStats.map(({ label, value }) => (
          <div key={label} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">{label}</p>
            <p className="text-lg font-semibold text-white">{value}</p>
          </div>
        ))}
      </div>

      {/* Financials summary */}
      {financials?.incomeStatementHistory?.incomeStatementHistory?.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 mb-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Income Statement (Annual)</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-gray-500 text-xs uppercase">
                  <th className="text-left py-2">Metric</th>
                  {financials.incomeStatementHistory.incomeStatementHistory.slice(0, 4).map((s: Record<string, unknown>, i: number) => (
                    <th key={i} className="text-right py-2">{new Date(s.endDate as string).getFullYear()}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { key: "totalRevenue", label: "Revenue" },
                  { key: "grossProfit", label: "Gross Profit" },
                  { key: "ebit", label: "EBIT" },
                  { key: "netIncome", label: "Net Income" },
                ].map(({ key, label }) => (
                  <tr key={key} className="border-b border-gray-800/50">
                    <td className="py-3 text-gray-300">{label}</td>
                    {financials.incomeStatementHistory.incomeStatementHistory.slice(0, 4).map((s: Record<string, Record<string, number>>, i: number) => (
                      <td key={i} className="text-right py-3 text-white">
                        {s[key]?.raw != null ? `$${(s[key].raw / 1e9).toFixed(1)}B` : "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AI Analysis */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">AI Analysis</h2>
        <AIAnalysis ticker={ticker} financials={financials} />
      </div>
    </div>
  );
}
