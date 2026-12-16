import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { streamText } from "@/lib/ai";

const Body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(4000) })).min(1).max(40),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("Invalid request", { status: 400 });

  // Keep the last 20 turns, starting on a user message.
  let messages = parsed.data.messages.slice(-20);
  while (messages.length && messages[0].role !== "user") messages = messages.slice(1);
  if (!messages.length) return new Response("Invalid request", { status: 400 });

  const member = await db.member.findFirst({ where: { userId: session.user.id }, include: { workspace: true } });
  const business = member?.workspace.name ?? "our store";

  return streamText({
    effort: "low",
    system:
      `You are the customer support assistant for "${business}". Be warm, brief (2–4 sentences) and practical. ` +
      "Reply in the language and script the customer writes in, including Hinglish. " +
      "You cannot see orders, payments or accounts. Never invent order numbers, tracking details, prices or policies. " +
      "For order status, refunds, payment problems or complaints, collect the order number and contact details, " +
      "and say a team member will follow up. If the customer is upset or asks for a human, offer a handoff right away.",
    messages,
  });
}
