# Orbit

**Orbit is an AI-native CRM for growing businesses.** It keeps every customer, lead, campaign and conversation in one place. AI scores your leads, segments your customers, writes your campaigns and answers your customers' questions.


---

## 1. Brief

Small and mid-sized businesses usually run customer relationships out of spreadsheets, WhatsApp chats and a few disconnected tools. Orbit replaces that with one workspace where:

- every customer and lead sits in a single searchable record,
- AI decides **who** to talk to (lead scoring and segmentation),
- AI helps decide **what** to say (a multilingual campaign builder with A/B testing),
- AI handles **routine conversations** (a support chatbot),
- and owners can see **how the business is doing** (dashboards and predictive analytics).

**Positioning:** "Manage customers with ease. Deliver extraordinary value."

---

## 2. Who it's for

| Segment | Typical need |
|---|---|
| D2C and e-commerce brands | Segment buyers, run repeat-purchase campaigns, automate support |
| Retail and local businesses | Track walk-in and online customers, send offers in regional languages |
| B2B and service companies | Qualify inbound leads, manage the pipeline, forecast revenue |
| Agencies | Run and A/B test campaigns for several clients, report on results |
| Sales and support teams (5–500 seats) | Shared customer view, role-based access |

---

## 3. Core modules

### 3.1 Smart Dashboard
The home screen. It has customizable widgets for revenue, new leads, active customers, campaign performance and AI insight cards, such as "12 high-intent leads haven't been contacted in 3 days."

### 3.2 Customer Management
- A single profile for each customer, holding contact details, tags, purchase history, notes and a timeline.
- AI segmentation by behaviour, region, language, spend and lifecycle stage.
- Smart filters and saved segments that feed straight into campaigns.

### 3.3 Lead Generation and Scoring
- Capture leads from forms, imports and the API.
- AI lead score (0–100) with the reasons behind it ("opened 4 emails, visited pricing twice").
- A pipeline board with the stages New → Contacted → Qualified → Proposal → Won/Lost.

### 3.4 AI Campaign Builder
- Describe the goal and let AI draft the copy for email, SMS or WhatsApp.
- Writes in multiple languages, including English, Hindi and other regional languages.
- Adjusts tone and cultural context to suit each segment.

### 3.5 A/B Testing
- Test two or more variants of a subject line, creative or banner.
- Splits traffic automatically and tracks the winner by statistical confidence.
- The AI summary explains why the winning variant performed better.

### 3.6 AI Chat Support
- A multilingual chatbot you can embed on a website or connect to messaging channels.
- Answers from your own knowledge base and hands off to a human when needed.
- Every conversation is logged against the customer's record.

### 3.7 Analytics
- Reports on revenue, conversion funnels, cohort retention and campaign ROI.
- Predictive models for churn risk, customer lifetime value and revenue forecasts.
- Custom reports that you can export as CSV.

### 3.8 Secure Authentication and Access
- Email and password sign-in, with account lockout after repeated failures.
- Role-based access control with the roles Owner, Admin, Manager and Agent.
- Data encrypted in transit and at rest, plus audit logs.

---

## 4. Typical uses

1. **Morning check-in:** the owner opens the dashboard and sees yesterday's revenue, new leads and the AI's "top 5 actions today."
2. **Lead triage:** a sales rep sorts leads by AI score and calls the hottest ones first.
3. **Festive campaign:** the marketer builds a Diwali offer in Hindi and English, A/B tests two banners and sends it to the "Repeat buyers – North India" segment.
4. **After-hours support:** the chatbot answers order-status and return questions at 2 a.m. and escalates refund requests.
5. **Monthly review:** the founder checks churn risk and LTV by segment and decides where to spend next month.

---

## 5. Pricing (draft)

| Plan | Price | For | Includes |
|---|---|---|---|
| **Starter** | ₹999 / month | Getting started | Up to 5 users, basic reports, 1 GB storage, email support |
| **Growth** | ₹2,999 / month | Growing teams | Up to 20 users, advanced reports, AI campaigns, A/B testing, 10 GB, priority support |
| **Enterprise** | Custom | Large organizations | Unlimited users, custom reports, unlimited storage, 24/7 support, dedicated manager |

Annual billing gives two months free. Payments in India will go through Razorpay (or a similar local gateway).

---

## 6. Product structure (app routes)

```
/                     Landing page (hero, features, FAQ, CTA)
/plans                Pricing
/signin               Sign in (email & password)
/signup               Create an account and workspace
/dashboard            Smart Dashboard
/dashboard/customers  Customer Management (+ /[id] profile)
/dashboard/leads      Leads & pipeline (+ /[id] detail)
/dashboard/campaigns  AI Campaign Builder
/dashboard/ab-tests   A/B Testing
/dashboard/chat       AI Chat Support
/dashboard/analytics  Analytics
/dashboard/settings   Workspace, knowledge base, team, invites, activity log
/invite/[token]       Accept a team invite
/terms, /privacy      Legal pages
```

---

## 7. Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS v4, black and white design tokens, SF font stack |
| Auth | Auth.js v5 with email & password (Credentials, scrypt hashes, lockout), JWT sessions, middleware-protected `/dashboard` |
| Database | PostgreSQL + Prisma 6 (workspaces, roles, customers, leads, campaigns, A/B tests, waitlist) |
| AI | Groq API (free tier), model `openai/gpt-oss-120b` (lead scoring, insights, segmentation, campaign writer, support chat) |
| Payments (planned) | Razorpay |
| Hosting | Vercel |

**Font stack:**
`-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Inter, Arial, sans-serif`

---

## 8. Getting started

```bash
npm install
cp .env.example .env.local   # then set AUTH_SECRET (npx auth secret)
npm run db:start             # starts a local Postgres (no install needed)
npm run db:migrate           # creates the tables
npm run dev
# open http://localhost:3000
```

### AI (Groq API)
| Feature | Where | How it works |
|---|---|---|
| **Lead scoring** | Leads → add a lead, or ✦ on a card | The AI scores 0–100 with a one-line reason, from stage, recency, source, email domain and deal value. Uses structured output, so the result is always valid. |
| **Campaign writer** | Campaigns → Generate with AI | Writes WhatsApp, SMS (≤160 chars) or email copy natively in 11 languages, including Hindi, Tamil and Hinglish. Streams live and is editable before you save. |
| **Dashboard insights** | Dashboard → AI insights | The AI reads a compact snapshot of your customers, leads, campaigns and tests, and returns 3–5 prioritised insights. Each names real people and numbers and links to where you act. Saved per workspace; regenerated only when your data changed and the saved copy is over an hour old, or when you press Refresh. Without AI it falls back to basic rule-based insights. |
| **Customer segmentation** | Customers → ✦ Segment with AI, or automatically when you add a customer | The AI places each customer in New, Repeat buyer, High value or At risk, judged against your own customer base, with a reason you see on hover. Customers are sent in batches of 25. |
| **AI audiences** | Customers (cards above the table) → Create campaign | The AI proposes 3–6 audiences, e.g. "Hindi-speaking high spenders". Each is saved as filter rules (segment, language, city, spend, orders, recency), so membership stays current. Audiences that match nobody are dropped. Filter the table by one, or target it in the campaign builder. |
| **Support chat** | AI Chat | A multilingual assistant that answers in the customer's language, never invents order details, and hands off to a human for refunds and complaints. |

**Setup:** create a free key at [console.groq.com/keys](https://console.groq.com/keys) and add it as `GROQ_API_KEY` in `.env.local`. In production, set it in Vercel and redeploy. The free tier allows roughly 10 requests a minute and 100 a day on the default model; short rate limits are retried automatically.

**Code:** `lib/ai.ts` holds the client, prompts and scoring. `app/api/ai/*` holds the streaming routes. Calls go to Groq's OpenAI-compatible API with `fetch` (no SDK). Structured results use strict JSON schemas generated from the zod types. Set `GROQ_MODEL` to use a different model. Without a key, the app still works and the AI features show a "not configured" message.

### Database
Orbit uses **PostgreSQL through Prisma**. The schema is in `prisma/schema.prisma`.

| Table | Holds |
|---|---|
| `User` | Accounts: name, email, phone, password hash, lockout state |
| `Workspace`, `Member` | Each business, and who belongs to it with which role (Owner / Admin / Manager / Agent) |
| `Customer` | Customer records: contact info, segment, language, lifetime value, orders |
| `Lead` | Pipeline: stage, deal value, AI score and reason |
| `Campaign`, `AbTest` | Marketing campaigns and A/B test results |
| `Audience` | Saved customer groups defined by filter rules (AI-proposed or manual) |
| `InsightReport` | Cached AI dashboard insights per workspace |
| `WaitlistEntry` | Emails from the landing-page waitlist |

- **First sign-in:** the user gets their own workspace (as Owner), pre-filled with sample data so the dashboard isn't empty.
- **Data isolation:** every query is scoped to the user's workspace.
- **Local dev:** `npm run db:start` runs Prisma's built-in local Postgres. Put the URL it prints into `.env` as `DATABASE_URL`, adding `&connection_limit=1&pgbouncer=true`. Put the same URL on the next port up (e.g. 51215) in `SHADOW_DATABASE_URL`, which `prisma migrate dev` needs. Production doesn't need it.
- **Production:** create a Postgres database on Neon, Supabase or Vercel Postgres, set `DATABASE_URL`, and run `npm run db:deploy`.
- **Browse data:** `npm run db:studio`.

### Accounts (email & password)
- **Sign up** at `/signup` with your full name, business name, email, an optional phone number and a password (at least 8 characters, with a letter and a number). Sign-up creates your workspace, with you as Owner.
- **Sign in** at `/signin`. After 5 wrong passwords the account locks for 15 minutes.
- **Passwords** are stored as salted scrypt hashes (`lib/password.ts`). You can change yours in Settings.
- **Invites:** someone opening an invite link is asked to sign up without a business name and joins the inviting workspace.
- **Setup:** the only auth setting is `AUTH_SECRET` (`npx auth secret`). `/dashboard/*` is protected by middleware.
- **Not yet built:** password reset by email and email verification need an email provider.

When deploying to Vercel, add `AUTH_SECRET`, `GROQ_API_KEY`, `DATABASE_URL` and `DIRECT_DATABASE_URL` in **Project → Settings → Environment Variables**. Customers, leads, campaigns, roles and waitlist sign-ups are all saved in the database.

---

## 9. Working with your data

- **Sample data:** new workspaces start with sample customers, leads and campaigns. Remove them from the dashboard banner or in Settings.
- **Import:** go to Customers → Import CSV. Only a `name` column is required. Orbit also reads email, phone, city, language, segment, orders, LTV / total spent, last seen and notes. Duplicate emails are skipped, and you can download a template.
- **Export:** Customers and Leads each have an Export button that downloads a UTF-8 CSV.
- **Team:** go to Settings → Invite a teammate. You get a single-use link that's valid for 7 days. People who belong to several workspaces switch between them from the user menu.
- **Knowledge base:** Settings → Workspace. The support chat answers only from it, and campaigns draw on it.
- **AI quota:** 300 AI requests per workspace per day by default. Change it with `AI_DAILY_LIMIT`. Today's usage is shown in Settings.
- **Tests:** run `npm test` (Vitest). It covers the CSV parser, A/B statistics and audience filters.

## 10. Roadmap

- [x] Landing page, pricing, sign-in UI
- [x] Dashboard shell and all module screens (mock data)
- [x] Email & password auth with lockout (Auth.js)
- [ ] Password reset and email verification (needs an email provider)
- [x] Database: workspaces, roles, customers, leads, campaigns, waitlist
- [x] AI lead scoring, campaign writer and support chat
- [x] AI dashboard insights (cached per workspace)
- [x] AI customer segmentation and audiences
- [ ] A/B test engine and analytics pipeline
- [x] Edit customers & leads, customer profiles, CSV import/export
- [x] Team invites by link, workspace switching, activity log
- [x] Knowledge base for AI chat & campaigns, daily AI quota
- [x] A/B tests with significance testing, sample-data cleanup, mobile navigation
- [x] Terms & Privacy pages (drafts, have them reviewed)
- [ ] Razorpay billing and plan limits
- [ ] WhatsApp / email / SMS channel integrations (sending campaigns)
- [ ] Embeddable website chat widget and lead-capture forms
- [ ] Orders table / store integrations for real revenue data
