import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { AudienceFilters } from "@/lib/audience";
import { AiLimitError } from "@/lib/quota";

// Credentials: ANTHROPIC_API_KEY (or a local `ant auth login` profile).
const client = new Anthropic();

export const MODEL = "claude-opus-5-5";

// If Claude declines a request on safety grounds, the API automatically
// retries it on a suitable fallback model inside the same call.
const FALLBACK = {
  betas: ["server-side-fallback-2026-07-01"] as Anthropic.Beta.AnthropicBeta[],
  fallbacks: "default" as const,
};

/** Turn SDK errors into a message we can show in the UI. */
export function aiErrorMessage(e: unknown): string {
  if (e instanceof AiLimitError) return e.message;
  if (e instanceof Anthropic.AuthenticationError) return "Claude API key is invalid. Check ANTHROPIC_API_KEY in .env.local.";
  if (e instanceof Anthropic.PermissionDeniedError) return "This Claude API key doesn't have access to the model.";
  if (e instanceof Anthropic.RateLimitError) return "Claude is rate-limited right now. Try again in a moment.";
  if (e instanceof Anthropic.APIError && e.status) return `Claude API error (${e.status}). Try again.`;
  if (e instanceof Anthropic.APIConnectionError) return "Couldn't reach the Claude API. Check your connection.";
  if (e instanceof Error && /auth|api key|credential/i.test(e.message))
    return "AI isn't configured yet. Add ANTHROPIC_API_KEY to .env.local and restart.";
  return "Something went wrong talking to Claude.";
}

// ─── Lead scoring (structured output) ─────────────────────────────────────────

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

  const res = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 4000,
    ...FALLBACK,
    output_config: { effort: "low", format: betaZodOutputFormat(LeadScore) },
    system:
      `You score sales leads for "${business}", a business using the Orbit CRM. ` +
      "Judge how likely the lead is to buy soon using only the facts given. Weigh, roughly in this order: pipeline stage, " +
      "how recently they were active, source quality (referrals and demo requests are warm, walk-ins and cold lists are cool), " +
      "a company email over a personal one, and deal size. Don't invent facts. If information is thin, score near 40–55 and say what's missing.",
    messages: [{ role: "user", content: facts }],
  });

  if (res.stop_reason === "refusal" || !res.parsed_output) throw new Error("Claude could not score this lead");
  const { score, reason } = res.parsed_output;
  return { score: Math.max(0, Math.min(100, Math.round(score))), reason: reason.trim() };
}

// ─── Dashboard insights (structured output) ───────────────────────────────────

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
  const res = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 8000,
    ...FALLBACK,
    output_config: { effort: "medium", format: betaZodOutputFormat(InsightList) },
    system:
      `You are the analyst inside Orbit, the CRM used by "${business}". From the JSON snapshot of their CRM, ` +
      "give the owner 3–5 insights for today, most important first. Each one must lead to a concrete action: " +
      "who to call, which customers to win back, which campaign or segment to change. Prefer revenue impact and urgency. " +
      "Cite real names and numbers from the snapshot. Never invent data, and don't restate a number without saying what to do about it. " +
      "Amounts are Indian rupees; write them like ₹1,20,000. If the data is too thin for an insight, say what to record instead.",
    messages: [{ role: "user", content: JSON.stringify(snapshot) }],
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) throw new Error("Claude could not generate insights");
  return res.parsed_output.insights.slice(0, 5);
}

// ─── Customer segmentation (structured output) ────────────────────────────────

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

/** Assign a lifecycle segment to each customer row (send ≤ 80 rows per call). */
export async function classifyCustomers(rows: CustomerRow[], business: string, context: string) {
  const res = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    ...FALLBACK,
    output_config: { effort: "low", format: betaZodOutputFormat(Assignments) },
    system: `You segment customers for "${business}". ${LIFECYCLE_RULES} Return exactly one assignment per input ref.`,
    messages: [{ role: "user", content: `Customer base: ${context}\n\nCustomers:\n${JSON.stringify(rows)}` }],
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) throw new Error("Claude could not segment these customers");
  return res.parsed_output.assignments;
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
  const res = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    ...FALLBACK,
    output_config: { effort: "medium", format: betaZodOutputFormat(Proposals) },
    system:
      `You are a marketing analyst for "${business}". From the customer data, propose 3–6 audiences worth targeting with different campaigns. ` +
      "Combine behaviour (lifecycle, recency, orders, spend) with region and language where it makes the group more actionable, e.g. for a regional-language festive campaign. " +
      "Each audience is defined only by its filters, so the filters must actually select the group you describe: use language and city names exactly as they appear in the data, " +
      "and leave a filter empty or null when it shouldn't constrain. Avoid audiences that are near-duplicates of each other or of a single lifecycle segment.",
    messages: [{ role: "user", content: JSON.stringify(summary) }],
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) throw new Error("Claude could not propose audiences");
  return res.parsed_output.audiences.slice(0, 6);
}

// ─── Streaming text (campaign copy, chat) ─────────────────────────────────────

type StreamParams = {
  system: string;
  messages: Anthropic.Beta.BetaMessageParam[];
  effort: "low" | "medium" | "high";
};

/** Stream Claude's reply to the browser as plain text. */
export function streamText({ system, messages, effort }: StreamParams): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const stream = client.beta.messages.stream({
          model: MODEL,
          max_tokens: 8000,
          ...FALLBACK,
          output_config: { effort },
          system,
          messages,
        });
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") controller.enqueue(encoder.encode("\n\n[Claude declined to answer this request.]"));
        if (final.stop_reason === "max_tokens") controller.enqueue(encoder.encode("…"));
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
