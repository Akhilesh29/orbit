import { db } from "@/lib/db";
import { abStats } from "@/lib/abtest";

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000);

/** Sample data so a brand-new workspace isn't empty. */
export async function seedWorkspace(workspaceId: string) {
  const w = { workspaceId, sample: true };
  await db.$transaction([
    db.customer.createMany({
      data: [
        { ...w, name: "Aarav Sharma", email: "aarav@example.com", city: "Delhi", language: "Hindi", segment: "REPEAT_BUYER", ltv: 48200, orders: 14, lastSeenAt: daysAgo(0.1) },
        { ...w, name: "Priya Nair", email: "priya@example.com", city: "Kochi", language: "Malayalam", segment: "HIGH_VALUE", ltv: 91500, orders: 22, lastSeenAt: daysAgo(1) },
        { ...w, name: "Rohan Mehta", email: "rohan@example.com", city: "Mumbai", language: "English", segment: "AT_RISK", ltv: 12300, orders: 4, lastSeenAt: daysAgo(38) },
        { ...w, name: "Sneha Iyer", email: "sneha@example.com", city: "Chennai", language: "Tamil", segment: "NEW", ltv: 2400, orders: 1, lastSeenAt: daysAgo(0.2) },
        { ...w, name: "Karan Gill", email: "karan@example.com", city: "Chandigarh", language: "Punjabi", segment: "REPEAT_BUYER", ltv: 33900, orders: 9, lastSeenAt: daysAgo(3) },
        { ...w, name: "Meera Joshi", email: "meera@example.com", city: "Pune", language: "Marathi", segment: "HIGH_VALUE", ltv: 76800, orders: 18, lastSeenAt: daysAgo(0.25) },
        { ...w, name: "Vikram Rao", email: "vikram@example.com", city: "Bengaluru", language: "Kannada", segment: "AT_RISK", ltv: 8900, orders: 3, lastSeenAt: daysAgo(52) },
        { ...w, name: "Ananya Das", email: "ananya@example.com", city: "Kolkata", language: "Bengali", segment: "NEW", ltv: 3100, orders: 1, lastSeenAt: daysAgo(0.05) },
      ],
    }),
    db.lead.createMany({
      data: [
        { ...w, name: "Ishaan Kapoor", company: "Kapoor Textiles", source: "Website", score: 92, stage: "QUALIFIED", value: 180000, scoreReason: "Visited pricing 3×, opened 4 emails" },
        { ...w, name: "Neha Verma", company: "BloomCart", source: "Referral", score: 87, stage: "PROPOSAL", value: 240000, scoreReason: "Requested demo, 50+ employees" },
        { ...w, name: "Arjun Reddy", company: "Reddy Foods", source: "Instagram", score: 74, stage: "CONTACTED", value: 95000, scoreReason: "Replied to campaign within 1h" },
        { ...w, name: "Kavya Menon", company: "Menon Clinics", source: "Website", score: 61, stage: "NEW", value: 60000, scoreReason: "Downloaded guide" },
        { ...w, name: "Dev Patel", company: "Patel Hardware", source: "Walk-in", score: 45, stage: "NEW", value: 40000, scoreReason: "Single visit, no email engagement" },
        { ...w, name: "Riya Sen", company: "Sen Studio", source: "LinkedIn", score: 81, stage: "WON", value: 120000, scoreReason: "Signed Growth plan" },
        { ...w, name: "Aditya Kulkarni", company: "Kulkarni Logistics", source: "Webinar", score: 68, stage: "CONTACTED", value: 150000, scoreReason: "Attended webinar, asked 2 questions" },
      ],
    }),
    db.campaign.createMany({
      data: [
        { ...w, name: "Diwali Sale — Repeat buyers", channel: "WhatsApp", segment: "REPEAT_BUYER", language: "Hindi", status: "LIVE", sent: 4200, openRate: 68, convRate: 9.4, content: "इस दिवाली फेस्टिव कलेक्शन पर 30% तक की छूट! ✨" },
        { ...w, name: "Win-back — At risk", channel: "Email", segment: "AT_RISK", status: "SCHEDULED", content: "We miss you! Here's 20% off your next order." },
        { ...w, name: "New arrivals — Tamil Nadu", channel: "SMS", segment: "NEW", language: "Tamil", status: "COMPLETED", sent: 1800, openRate: 41, convRate: 5.2, content: "புதிய வருகைகள் இப்போது கிடைக்கின்றன!" },
      ],
    }),
    db.abTest.createMany({
      data: [
        abTest(w, "Diwali banner", "Click-through", "Gold lamps", 2400, 101, "Family gifting", 2400, 146),
        abTest(w, "Email subject line", "Open rate", "Your festive offer is here", 420, 130, "Aarav, 30% off just for you", 410, 152),
      ],
    }),
  ]);
}

function abTest(w: { workspaceId: string; sample: boolean }, name: string, metric: string,
  variantA: string, visitorsA: number, conversionsA: number, variantB: string, visitorsB: number, conversionsB: number) {
  const st = abStats(visitorsA, conversionsA, visitorsB, conversionsB);
  return { ...w, name, metric, variantA, variantB, visitorsA, conversionsA, visitorsB, conversionsB,
    valueA: st.rateA, valueB: st.rateB, confidence: st.confidence, status: st.status };
}
