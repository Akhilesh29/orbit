import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/lib/db";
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
  const session = await auth();
  if (!session?.user?.id) return new Response("Unauthorized", { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response("Invalid request", { status: 400 });
  const { goal, segment, channel, language } = parsed.data;

  const member = await db.member.findFirst({ where: { userId: session.user.id }, include: { workspace: true } });
  const business = member?.workspace.name ?? "the business";

  return streamText({
    effort: "medium",
    system:
      `You write marketing campaigns for "${business}". ` +
      `Write natively in ${language} (not a translation from English), using the script that ${language} speakers normally read. ` +
      "Fit the tone to the audience segment and to Indian cultural context where relevant (festivals, regional references). " +
      `${channelRules[channel]} ` +
      "Use [link] where a URL goes. Don't invent specific prices, dates or discounts the goal doesn't state. " +
      "Output only the campaign copy: no preamble, no notes, no alternatives.",
    messages: [{ role: "user", content: `Campaign goal: ${goal}\nAudience segment: ${segment}\nChannel: ${channel}` }],
  });
}
