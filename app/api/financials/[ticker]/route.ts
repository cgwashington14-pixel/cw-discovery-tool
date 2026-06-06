import { NextRequest, NextResponse } from "next/server";
import yahooFinance from "yahoo-finance2";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ ticker: string }> }
) {
  const { ticker } = await params;

  try {
    const summary = await yahooFinance.quoteSummary(ticker.toUpperCase(), {
      modules: [
        "incomeStatementHistory",
        "balanceSheetHistory",
        "cashflowStatementHistory",
        "defaultKeyStatistics",
        "financialData",
        "summaryProfile",
      ],
    });

    return NextResponse.json(summary);
  } catch {
    return NextResponse.json({ error: `Could not fetch financials for ${ticker}` }, { status: 400 });
  }
}
