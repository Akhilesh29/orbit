import { z } from "zod";
import { resolveWorkspace } from "@/lib/workspace";
import { consumeAi } from "@/lib/quota";
import { aiErrorMessage } from "@/lib/ai";
import { streamText } from "@/lib/ai";

const Body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(4000) })).min(1).max(40),
});

export async function POST(req: Request) {
  const ctx = await resolveWorkspace();
  if (!ctx) return new Response("Your session expired. Sign in again.", { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("Invalid request", { status: 400 });

  // Keep the last 20 turns, starting on a user message.
  let messages = parsed.data.messages.slice(-20);
  while (messages.length && messages[0].role !== "user") messages = messages.slice(1);
  if (!messages.length) return new Response("Invalid request", { status: 400 });

  try {
    await consumeAi(ctx.workspace.id);
  } catch (e) {
    return new Response(aiErrorMessage(e), { status: 429 });
  }
  const { name, knowledge } = ctx.workspace;
  const business = name;

  return streamText({
    effort: "low",
    system:
      `You are the customer support assistant for "${business}". Be warm, brief (2–4 sentences) and practical. ` +
      "Reply in the language and script the customer writes in; Hinglish typed in English letters gets a Hinglish reply in English letters, not Devanagari. " +
      "You cannot see orders, payments or accounts. Never invent order numbers, tracking details, prices or policies. " +
      (knowledge?.trim()
        ? "Facts about the business (products, prices, shipping, returns, hours) may only come from the business information below; if it doesn't cover a question, say you'll check with the team. "
        : "No business information has been provided, so you know nothing about this business's products, prices, delivery areas, delivery times or policies. " +
          "Never answer yes or no to such questions (e.g. 'Do you ship to Chennai?'); say you'll check with the team and ask how they'd like to be contacted. ") +
      "For order status, refunds, payment problems or complaints, collect the order number and contact details, " +
      "and say a team member will follow up. If the customer is upset or asks for a human, offer a handoff right away." +
      (knowledge?.trim() ? `\n\n<business_information>\n${knowledge.trim()}\n</business_information>` : ""),
    messages,
  });
}
