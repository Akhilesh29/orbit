import { z } from "zod";
import { resolveWorkspace } from "@/lib/workspace";
import { consumeAi } from "@/lib/quota";
import { aiErrorMessage } from "@/lib/ai";
import { streamText } from "@/lib/ai";

const Body = z.object({
  goal: z.string().trim().min(3).max(1000),
  segment: z.string().max(400),
  channel: z.enum(["WhatsApp", "Email", "SMS"]),
  language: z.string().trim().min(2).max(30),
});

const channelRules: Record<z.infer<typeof Body>["channel"], string> = {
  SMS: "SMS: one message, at most 160 characters including any link placeholder. No emoji.",
  WhatsApp: "WhatsApp: 2–4 short lines, friendly, at most 2 emoji, end with one clear call to action.",
  Email: "Email: first line 'Subject: …' (under 50 characters), then a blank line, then a body of 60–120 words with one clear call to action.",
};

export async function POST(req: Request) {
  const ctx = await resolveWorkspace();
  if (!ctx) return new Response("Your session expired. Sign in again.", { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("Invalid request", { status: 400 });
  const { goal, segment, channel, language } = parsed.data;

  try {
    await consumeAi(ctx.workspace.id);
  } catch (e) {
    return new Response(aiErrorMessage(e), { status: 429 });
  }
  const { name, knowledge } = ctx.workspace;
  const business = name;

  return streamText({
    effort: "medium",
    system:
      `You write marketing campaigns for "${business}". ` +
      `Write natively in ${language} (not a translation from English), using the script that ${language} speakers normally read. ` +
      "Fit the tone to the audience segment and to Indian cultural context where relevant (festivals, regional references). " +
      `${channelRules[channel]} ` +
      "Use [link] where a URL goes. Don't invent specific prices, dates or discounts the goal doesn't state. " +
      "Output only the campaign copy: no preamble, no notes, no alternatives." +
      (knowledge?.trim() ? `\n\nBusiness information you may draw on (don't contradict it):\n<business_information>\n${knowledge.trim()}\n</business_information>` : ""),
    messages: [{ role: "user", content: `Campaign goal: ${goal}\nAudience segment: ${segment}\nChannel: ${channel}` }],
  });
}
