import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Privacy Policy · Orbit" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <p>This policy explains what Orbit collects, why, and who processes it.</p>
      <h2>What we collect</h2>
      <ul>
        <li><b>Account data:</b> your name, email address, optional phone number and business name. Passwords are stored only as salted one-way hashes; we never see them.</li>
        <li><b>Workspace data:</b> the customers, leads, campaigns, tests and settings you or your team add.</li>
        <li><b>Activity:</b> an activity log of changes inside each workspace, and a daily count of AI requests.</li>
        <li><b>Waitlist:</b> the email address you submit on our homepage.</li>
      </ul>
      <h2>How we use it</h2>
      <p>To run the service: signing you in, storing and showing your workspace data, producing the AI features you request, enforcing usage limits, and keeping the service secure. We don't sell personal data or use it for advertising.</p>
      <h2>AI processing</h2>
      <p>When you use an AI feature, the relevant data is sent to Anthropic's Claude API to produce the result. That can include lead details, a summary of customer records, campaign goals, chat messages and your knowledge base. Anthropic processes it to return the response under its commercial terms.</p>
      <h2>Service providers</h2>
      <ul>
        <li><b>Vercel</b>: hosting.</li>
        <li><b>Neon</b>: database hosting.</li>
        <li><b>Anthropic</b>: AI features.</li>
      </ul>
      <h2>Retention and your choices</h2>
      <p>Workspace data is kept until it is deleted by the workspace or the workspace is closed. You can export customers and leads as CSV, and delete records at any time. To have your account removed, contact us.</p>
      <h2>Security</h2>
      <p>Data is encrypted in transit, access within a workspace is controlled by roles, and each workspace's data is kept separate.</p>
    </LegalPage>
  );
}
