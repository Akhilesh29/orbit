import "server-only";
import { z } from "zod";
import { AudienceFilters } from "@/lib/audience";
import { AiLimitError } from "@/lib/quota";

// Groq's OpenAI-compatible API. Credentials: GROQ_API_KEY (free key at console.groq.com/keys).
const BASE_URL = "https://api.groq.com/openai/v1";
export const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

type Effort = "low" | "medium" | "high";
type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export class AiNotConfiguredError extends Error {}
export class GroqError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** Turn API errors into a message we can show in the UI. */
export function aiErrorMessage(e: unknown): string {
  if (e instanceof AiLimitError) return e.message;
  if (e instanceof AiNotConfiguredError)
    return "AI isn't configured yet. Add GROQ_API_KEY in Vercel (Project → Settings → Environment Variables) and redeploy.";
  if (e instanceof GroqError) {
    if (e.status === 401) return "The Groq API key is invalid. Check GROQ_API_KEY.";
    if (e.status === 429) return "The free AI limit was reached. Try again in a minute, or tomorrow if today's limit is used up.";
    return `AI service error (${e.status}). Try again.`;
  }
  if (e instanceof TypeError) return "Couldn't reach the AI service. Check your connection.";
  return "Something went wrong with the AI request.";
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** POST to Groq; on a short rate limit, wait and retry (up to twice). */
async function groq(body: Record<string, unknown>): Promise<Response> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new AiNotConfiguredError("GROQ_API_KEY is not set");
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, ...body }),
    });
    if (res.ok) return res;
    const wait = Number(res.headers.get("retry-after"));
    if (res.status === 429 && attempt < 2 && wait > 0 && wait <= 20) {
      await sleep(wait * 1000);
      continue;
    }
    const text = await res.text().catch(() => "");
    console.error(`[ai] Groq ${res.status}:`, text.slice(0, 500));
    throw new GroqError(res.status, text.slice(0, 300));
  }
}

/** Zod schema → JSON Schema in the shape Groq's strict mode needs. */
export function strictSchema(schema: z.ZodType): Record<string, unknown> {
  const fix = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(fix);
    if (!node || typeof node !== "object") return node;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node)) {
      if (k === "$schema") continue;
      // Drop zod's ±MAX_SAFE_INTEGER bounds on .int(); they add nothing.
      if ((k === "minimum" || k === "maximum") && typeof v === "number" && Math.abs(v) >= Number.MAX_SAFE_INTEGER) continue;
      out[k] = fix(v);
    }
    if (out.type === "object" && out.properties) {
      out.required = Object.keys(out.properties as object);
      out.additionalProperties = false;
    }
    return out;
  };
  return fix(z.toJSONSchema(schema)) as Record<string, unknown>;
}

/** One structured call: the reply is forced to match `schema`, then validated. */
async function structured<T extends z.ZodType>(opts: {
  name: string; schema: T; system: string; user: string; effort: Effort; maxTokens: number;
}): Promise<z.infer<T>> {
  const res = await groq({
    messages: [{ role: "system", content: opts.system }, { role: "user", content: opts.user }],
    max_completion_tokens: opts.maxTokens,
    reasoning_effort: opts.effort,
    response_format: { type: "json_schema", json_schema: { name: opts.name, strict: true, schema: strictSchema(opts.schema) } },
  });
  const data = await res.json();
  const content: string | undefined = data?.choices?.[0]?.message?.content;
  let json: unknown;
  try { json = JSON.parse(content ?? ""); } catch { json = undefined; }
  const parsed = opts.schema.safeParse(json);
  if (!parsed.success) throw new Error(`AI returned an unexpected ${opts.name} response`);
  return parsed.data;
}

// ─── Lead scoring ─────────────────────────────────────────────────────────────

const LeadScore = z.object({
  score: z.number().int().describe("Purchase likelihood from 0 (cold) to 100 (ready to buy)"),
  reason: z.string().describe("One short sentence, max 15 words, citing the strongest signals"),
});

export type LeadInput = {
  name: string; company: string | null; email: string | null; source: string;
  value: number; stage: string; createdAt: Date; updatedAt: Date;
};

export async function scoreLead(lead: LeadInput, business: string): Promise<z.infer<typeof LeadScore>> {
  const days = (d: Date) => Math.round((Date.now() - d.getTime()) / 86_400_000);
  const domain = lead.email?.split("@")[1];
  const facts = [
    `Name: ${lead.name}`,
    `Company: ${lead.company ?? "unknown"}`,
    `Email domain: ${domain ?? "none given"}${domain && /gmail|yahoo|hotmail|outlook/.test(domain) ? " (personal)" : ""}`,
    `Source: ${lead.source}`,
    `Estimated deal value: ₹${lead.value.toLocaleString("en-IN")}`,
    `Pipeline stage: ${lead.stage}`,
    `Created ${days(lead.createdAt)} days ago, last updated ${days(lead.updatedAt)} days ago`,
  ].join("\n");

  const { score, reason } = await structured({
    name: "lead_score",
    schema: LeadScore,
    effort: "low",
    maxTokens: 1500,
    system:
      `You score sales leads for "${business}", a business using the Orbit CRM. ` +
      "Judge how likely the lead is to buy soon using only the facts given. Weigh, roughly in this order: pipeline stage, " +
      "how recently they were active, source quality (referrals and demo requests are warm, walk-ins and cold lists are cool), " +
      "a company email over a personal one, and deal size. Don't invent facts. If information is thin, score near 40–55 and say what's missing.",
    user: facts,
  });
  return { score: Math.max(0, Math.min(100, Math.round(score))), reason: reason.trim() };
}

// ─── Dashboard insights ───────────────────────────────────────────────────────

export const insightLinks = [
  "/dashboard/leads", "/dashboard/customers", "/dashboard/customers?segment=AT_RISK",
  "/dashboard/customers?segment=HIGH_VALUE", "/dashboard/campaigns", "/dashboard/ab-tests", "/dashboard/analytics",
] as const;

export const Insight = z.object({
  priority: z.enum(["high", "medium", "low"]),
  title: z.string().describe("Headline, max 8 words"),
  detail: z.string().describe("1–2 sentences citing the specific names and numbers from the data"),
  action: z.string().describe("Imperative next step, max 6 words, e.g. 'Call Ishaan today'"),
  link: z.enum(insightLinks).describe("The Orbit page where the user takes this action"),
});
export type Insight = z.infer<typeof Insight>;

const InsightList = z.object({ insights: z.array(Insight) });

export async function generateInsights(snapshot: object, business: string): Promise<Insight[]> {
  const res = await structured({
    name: "insights",
    schema: InsightList,
    effort: "medium",
    maxTokens: 3000,
    system:
      `You are the analyst inside Orbit, the CRM used by "${business}". From the JSON snapshot of their CRM, ` +
      "give the owner 3–5 insights for today, most important first. Each one must lead to a concrete action: " +
      "who to call, which customers to win back, which campaign or segment to change. Prefer revenue impact and urgency. " +
      "Cite real names and numbers from the snapshot. Never invent data, and don't restate a number without saying what to do about it. " +
      "Amounts are Indian rupees; write them like ₹1,20,000. If the data is too thin for an insight, say what to record instead.",
    user: JSON.stringify(snapshot),
  });
  return res.insights.slice(0, 5);
}

// ─── Customer segmentation ────────────────────────────────────────────────────

const Lifecycle = z.enum(["NEW", "REPEAT_BUYER", "HIGH_VALUE", "AT_RISK"]);
const Assignments = z.object({
  assignments: z.array(z.object({
    ref: z.string().describe("The customer's ref from the input"),
    segment: Lifecycle,
    reason: z.string().describe("Max 12 words citing the deciding facts"),
  })),
});

export type CustomerRow = { ref: string; city: string | null; language: string; orders: number; ltv: number; daysSinceSeen: number; daysAsCustomer: number; notes: string | null };

const LIFECYCLE_RULES =
  "Lifecycle segments: NEW = joined recently with at most 1–2 orders; REPEAT_BUYER = buys regularly and was active recently; " +
  "HIGH_VALUE = among the top spenders in THIS business and still active; AT_RISK = used to buy but has gone quiet for much longer than their usual gap (≈30+ days), " +
  "especially if they spent well. Judge value relative to this customer base, not absolute amounts.";

/** Assign a lifecycle segment to each customer row (send a small batch per call). */
export async function classifyCustomers(rows: CustomerRow[], business: string, context: string) {
  const res = await structured({
    name: "segments",
    schema: Assignments,
    effort: "low",
    maxTokens: 3000,
    system: `You segment customers for "${business}". ${LIFECYCLE_RULES} Return exactly one assignment per input ref.`,
    user: `Customer base: ${context}\n\nCustomers:\n${JSON.stringify(rows)}`,
  });
  return res.assignments;
}

const Proposals = z.object({
  audiences: z.array(z.object({
    name: z.string().describe("Short, specific name, max 5 words"),
    description: z.string().describe("One sentence: who they are and why they matter"),
    filters: AudienceFilters,
    suggestion: z.string().describe("One concrete campaign idea for this group, max 20 words"),
  })),
});

/** Propose 3–6 actionable audiences, expressed as filter rules. */
export async function proposeAudiences(summary: object, business: string) {
  const res = await structured({
    name: "audiences",
    schema: Proposals,
    effort: "medium",
    maxTokens: 3500,
    system:
      `You are a marketing analyst for "${business}". From the customer data, propose 3–6 audiences worth targeting with different campaigns. ` +
      "Combine behaviour (lifecycle, recency, orders, spend) with region and language where it makes the group more actionable, e.g. for a regional-language festive campaign. " +
      "Each audience is defined only by its filters, so the filters must actually select the group you describe: use language and city names exactly as they appear in the data, " +
      "and leave a filter empty or null when it shouldn't constrain. Avoid audiences that are near-duplicates of each other or of a single lifecycle segment.",
    user: JSON.stringify(summary),
  });
  return res.audiences.slice(0, 6);
}

// ─── Streaming text (campaign copy, chat) ─────────────────────────────────────

type StreamParams = {
  system: string;
  messages: { role: "user" | "assistant"; content: string }[];
  effort: Effort;
};

/** Stream the model's reply to the browser as plain text. */
export function streamText({ system, messages, effort }: StreamParams): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const all: ChatMessage[] = [{ role: "system", content: system }, ...messages];
        const res = await groq({ messages: all, max_completion_tokens: 2000, reasoning_effort: effort, stream: true });
        const reader = res.body!.getReader();
        const decoder = new TextDecoder();
        let buf = "";
        let finish: string | null = null;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          for (const line of lines) {
            const data = line.startsWith("data:") ? line.slice(5).trim() : "";
            if (!data || data === "[DONE]") continue;
            const chunk = JSON.parse(data);
            if (chunk.error) throw new GroqError(500, String(chunk.error.message ?? "stream error"));
            const text = chunk.choices?.[0]?.delta?.content;
            if (text) controller.enqueue(encoder.encode(text));
            finish = chunk.choices?.[0]?.finish_reason ?? finish;
          }
        }
        if (finish === "length") controller.enqueue(encoder.encode("…"));
      } catch (e) {
        console.error("[ai] stream failed:", e);
        controller.enqueue(encoder.encode(`⚠︎ ${aiErrorMessage(e)}`));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
