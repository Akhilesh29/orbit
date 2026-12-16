"use client";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/Sidebar";
import { streamPost } from "@/lib/stream-client";

type Msg = { role: "user" | "assistant"; content: string };
const greeting: Msg = { role: "assistant", content: "Hi! I'm your Orbit support assistant. How can I help you today?" };
const examples = ["Where is my order?", "मुझे रिफंड चाहिए", "Do you ship to Chennai?"];

export default function Chat() {
  const [msgs, setMsgs] = useState<Msg[]>([greeting]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  // Block body: Chrome's scrollIntoView returns a Promise, and an effect must return nothing or a cleanup function.
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    const history: Msg[] = [...msgs, { role: "user", content: text.trim() }];
    setMsgs([...history, { role: "assistant", content: "" }]);
    setInput(""); setBusy(true);
    const setReply = (content: string) => setMsgs([...history, { role: "assistant", content }]);
    try {
      // The greeting is UI only; the API conversation starts at the first user message.
      await streamPost("/api/ai/chat", { messages: history.slice(1) }, setReply);
    } catch (e) {
      setReply(`⚠︎ ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader title="AI Chat Support" sub="Preview the multilingual assistant your customers will talk to. Powered by Claude."
        action={<button onClick={() => setMsgs([greeting])} className="btn-ghost">Reset</button>} />
      <div className="card mx-auto flex h-[600px] max-w-2xl flex-col">
        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : ""}`}>
              <p className={`max-w-[75%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-white text-black" : "bg-white/10"}`}>
                {m.content || <span className="animate-pulse muted">●●●</span>}
              </p>
            </div>
          ))}
          {msgs.length === 1 && (
            <div className="flex flex-wrap gap-2 pt-2">
              {examples.map((x) => <button key={x} onClick={() => send(x)} className="rounded-full border border-white/15 px-3 py-1.5 text-xs muted hover:text-white">{x}</button>)}
            </div>
          )}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 border-t border-white/10 p-4">
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type a message in any language…" className="input" />
          <button disabled={busy || !input.trim()} className="btn-primary disabled:opacity-60">Send</button>
        </form>
      </div>
    </>
  );
}
