import { randomUUID } from "crypto";
import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";
import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";

const COOKIE = "vendorlens_trial";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const CONTEXT = "Fictional sample portfolio: Northstar Analytics, analytics, $24,000 annual spend, renewal in 42 days; Acme Cloud, infrastructure, $18,000, renewal in 76 days; Atlas Workspace, productivity, $9,600, renewal in 120 days.";

export async function POST(request: NextRequest) {
  const existing = request.cookies.get(COOKIE)?.value;
  const sessionId = existing && UUID.test(existing) ? existing : randomUUID();
  const respond = (body: object, status = 200) => {
    const response = NextResponse.json(body, { status });
    response.cookies.set(COOKIE, sessionId, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
    response.headers.set("Cache-Control", "no-store");
    return response;
  };

  try {
    if (Number(request.headers.get("content-length") || 0) > 2048) return respond({ error: "Request too large." }, 413);
    const body = await request.text();
    if (body.length > 2048) return respond({ error: "Request too large." }, 413);
    const { question } = JSON.parse(body);
    if (typeof question !== "string" || !question.trim() || question.length > 400) return respond({ error: "Enter a question of up to 400 characters." }, 400);
    const db = await createServiceClient();
    const { data: remaining, error } = await db.rpc("reserve_trial_ai_request", { session_id: sessionId });
    if (error || typeof remaining !== "number") return respond({ error: "The AI demo is temporarily unavailable." }, 503);
    if (remaining === -1) return respond({ error: "The demo is at its daily capacity. Please try again tomorrow or create an account." }, 429);
    if (remaining === 0) return respond({ error: "You’ve used your two AI questions. Create an account to continue.", remaining: 0 }, 429);
    const result = await generateText({
      model: openai("gpt-4.1-mini"),
      system: `You answer questions about this fictional sample portfolio only. Do not assume other facts. Be concise. ${CONTEXT}`,
      prompt: question.trim(),
      maxOutputTokens: 256,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(20000),
    });
    return respond({ answer: result.text, remaining: remaining - 1 });
  } catch {
    return respond({ error: "The AI demo is temporarily unavailable. A request may have been used; please try again later." }, 503);
  }
}
