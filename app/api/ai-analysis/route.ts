import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic();

export async function POST(req: NextRequest) {
  const { ticker, financials, question } = await req.json();

  if (!ticker) {
    return NextResponse.json({ error: "ticker is required" }, { status: 400 });
  }

  const context = financials
    ? `Financial data for ${ticker}:\n${JSON.stringify(financials, null, 2)}`
    : `Ticker: ${ticker}`;

  const prompt = question
    ? `${context}\n\nUser question: ${question}`
    : `${context}\n\nProvide a concise investment analysis of this company covering: business model, recent financial performance, key strengths and risks, and valuation perspective. Be factual and balanced. Format with clear sections.`;

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });

    const text = message.content[0].type === "text" ? message.content[0].text : "";
    return NextResponse.json({ analysis: text });
  } catch {
    return NextResponse.json({ error: "AI analysis failed" }, { status: 500 });
  }
}
