import { NextRequest, NextResponse } from "next/server";
import { guide, urgent, priority, Language } from "../../../lib/assistant";
import { checkRateLimit, getClientIp } from "../../../lib/rateLimit";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_BODY_BYTES = 8 * 1024;

export async function GET() {
  const key = process.env.OPENAI_API_KEY;
  return NextResponse.json({ enabled: !!key }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const key = process.env.OPENAI_API_KEY;

  let body: { question?: unknown; language?: unknown } = {};
  try {
    const raw = await req.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
      return NextResponse.json(
        { error: "Payload too large" },
        { status: 413, headers: NO_STORE },
      );
    }
    body = raw ? JSON.parse(raw) : {};
  } catch {
    return NextResponse.json(
      { error: "Invalid question" },
      { status: 400, headers: NO_STORE },
    );
  }

  const { question, language } = body;
  if (
    typeof question !== "string" ||
    !question.trim() ||
    question.length > 700 ||
    typeof language !== "string" ||
    !Object.keys(guide).includes(language)
  ) {
    return NextResponse.json(
      { error: "Invalid question" },
      { status: 400, headers: NO_STORE },
    );
  }

  const g = guide[language as Language];
  if (urgent(question) || priority(question)) {
    return NextResponse.json(
      { answer: urgent(question) ? g.emergency : g.urgent },
      { headers: NO_STORE },
    );
  }
  if (!key) {
    return NextResponse.json(
      { error: "Guided mode available" },
      { status: 503, headers: NO_STORE },
    );
  }

  if (!checkRateLimit(`mahi:${getClientIp(req)}`, 10, 60_000)) {
    return NextResponse.json(
      { error: "Please try again later" },
      { status: 429, headers: NO_STORE },
    );
  }

  try {
    const instructions =
      "You are MAHI AI, a dental education assistant. Respond in " +
      language +
      ". Give concise general information. Do not diagnose, provide personalized treatment or medication/dose recommendations, or claim to book visits. Direct emergencies to local emergency services (112 in India); urgent dental symptoms to same-day dental care. For appointments tell patients to use the booking form. Do not request identifiers or medical records. Never fabricate clinic details.";

    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions,
        input: question,
        store: false,
        max_output_tokens: 420,
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!upstream.ok) throw Error();

    const resBody = await upstream.json(),
      answer = resBody.output
        ?.flatMap(
          (o: { content?: { type: string; text?: string }[] }) =>
            o.content || [],
        )
        .filter((c: { type: string }) => c.type === "output_text")
        .map((c: { text: string }) => c.text)
        .join("\n");
    if (!answer) throw Error();

    return NextResponse.json({ answer }, { headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { error: "Assistant temporarily unavailable" },
      { status: 503, headers: NO_STORE },
    );
  }
}
