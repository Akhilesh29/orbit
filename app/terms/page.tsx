import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Terms of Service · Orbit" };

export default function Terms() {
  return (
    <LegalPage title="Terms of Service">
      <p>These terms govern your use of Orbit, an AI-assisted customer relationship management (CRM) service. By signing in, you agree to them on behalf of yourself and the business whose workspace you use.</p>
      <h2>Your account and workspace</h2>
      <ul>
        <li>You sign in with your email and a password. Keep your password confidential; you are responsible for activity under your account.</li>
        <li>Each workspace belongs to its owner. Owners and admins control who can join and what role they have.</li>
        <li>You must have the right to upload the customer and lead data you add, including any consent your customers' local laws require.</li>
      </ul>
      <h2>Acceptable use</h2>
      <ul>
        <li>Don't use Orbit to send spam or unsolicited messages, to harass anyone, or for anything unlawful.</li>
        <li>Don't try to access other workspaces, overload the service, or get around usage limits.</li>
      </ul>
      <h2>AI features</h2>
      <p>Orbit uses AI models to score leads, segment customers, write campaign drafts, generate insights and answer chat messages. AI output can be wrong. Review it before you rely on it or send it to customers. AI features have daily usage limits per workspace.</p>
      <h2>Early access and pricing</h2>
      <p>Orbit is in early access. Features may change, and all plans are currently free. We will give notice before any paid billing begins.</p>
      <h2>Your data</h2>
      <p>You keep ownership of the data you put into Orbit. You can export customers and leads as CSV at any time. How we handle data is described in the <a className="underline" href="/privacy">Privacy Policy</a>.</p>
      <h2>Availability and liability</h2>
      <p>Orbit is provided "as is" without warranties. To the extent the law allows, we are not liable for indirect or consequential losses, or for decisions made from AI output.</p>
      <h2>Changes and termination</h2>
      <p>We may update these terms and will show the new date above. You can stop using Orbit at any time. We may suspend accounts that break these terms.</p>
    </LegalPage>
  );
}
