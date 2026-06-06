import { NextRequest, NextResponse } from "next/server";
import yahooFinance from "yahoo-finance2";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ ticker: string }> }
) {
  const { ticker } = await params;

  try {
    const [quote, historical] = await Promise.all([
      yahooFinance.quote(ticker.toUpperCase()),
      yahooFinance.historical(ticker.toUpperCase(), {
        period1: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
        period2: new Date(),
        interval: "1d",
      }),
    ]);

    return NextResponse.json({ quote, historical });
  } catch {
    return NextResponse.json({ error: `Could not fetch data for ${ticker}` }, { status: 400 });
  }
}
