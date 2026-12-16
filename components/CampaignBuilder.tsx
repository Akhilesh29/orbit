"use client";
import { useRef, useState, useTransition } from "react";
import type { Segment } from "@prisma/client";
import { I } from "./Icons";
import { saveCampaign } from "@/app/dashboard/actions";
import { segmentLabel, segments } from "@/lib/data";
import { streamPost } from "@/lib/stream-client";

const languages = ["English", "Hindi", "Hinglish", "Tamil", "Telugu", "Bengali", "Marathi", "Gujarati", "Kannada", "Malayalam", "Punjabi"];

export type AudienceOption = { id: string; name: string; description: string; size: number; suggestion: string | null };

export function CampaignBuilder({ audiences, initialAudience }: { audiences: AudienceOption[]; initialAudience?: string }) {
  const start = audiences.find((a) => a.id === initialAudience);
  const [goal, setGoal] = useState(start?.suggestion ?? "Diwali offer for repeat buyers, 30% off");
  // "seg:<SEGMENT>" for a lifecycle segment, "aud:<id>" for an AI audience
  const [target, setTarget] = useState(start ? `aud:${start.id}` : "seg:REPEAT_BUYER");
  const segment = target.startsWith("seg:") ? (target.slice(4) as Segment) : null;
  const audience = target.startsWith("aud:") ? audiences.find((a) => a.id === target.slice(4)) ?? null : null;
  const audienceText = audience ? `${audience.name}: ${audience.description}` : segment ? segmentLabel[segment] : "All customers";
  const [channel, setChannel] = useState("WhatsApp");
  const [lang, setLang] = useState("English");
  const [out, setOut] = useState("");
  const [generating, setGenerating] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, startSave] = useTransition();
  const abort = useRef<AbortController | null>(null);

  async function generate() {
    abort.current?.abort();
    abort.current = new AbortController();
    setGenerating(true); setSaved(false); setOut("");
    try {
      await streamPost("/api/ai/campaign", { goal, segment: audienceText, channel, language: lang }, setOut, abort.current.signal);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setOut(`⚠︎ ${(e as Error).message}`);
    } finally {
      setGenerating(false);
    }
  }

  const save = () => startSave(async () => {
    await saveCampaign({ name: goal.slice(0, 60), channel, segment, audienceId: audience?.id ?? null, language: lang, content: out });
    setSaved(true);
  });

  const failed = out.startsWith("⚠︎");
  return (
    <div className="card p-6">
      <h2 className="flex items-center gap-2 font-medium"><I.spark className="h-4 w-4" /> AI Campaign Builder</h2>
      <label className="mt-5 block text-xs muted">Goal</label>
      <textarea value={goal} onChange={(e) => setGoal(e.target.value)} rows={3} className="input mt-1 resize-none" />
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div><label className="text-xs muted">Audience</label>
          <select value={target} onChange={(e) => setTarget(e.target.value)} className="input mt-1">
            <optgroup label="Lifecycle">{segments.map((s) => <option key={s} value={`seg:${s}`}>{segmentLabel[s]}</option>)}</optgroup>
            {audiences.length > 0 && <optgroup label="✦ AI audiences">{audiences.map((a) => <option key={a.id} value={`aud:${a.id}`}>{a.name} ({a.size})</option>)}</optgroup>}
          </select></div>
        <div><label className="text-xs muted">Channel</label>
          <select value={channel} onChange={(e) => setChannel(e.target.value)} className="input mt-1">{["WhatsApp", "Email", "SMS"].map((c) => <option key={c}>{c}</option>)}</select></div>
        <div><label className="text-xs muted">Language</label>
          <select value={lang} onChange={(e) => setLang(e.target.value)} className="input mt-1">{languages.map((l) => <option key={l}>{l}</option>)}</select></div>
      </div>
      {audience && <p className="mt-2 text-xs muted">{audience.size} customers · {audience.description}</p>}
      <button onClick={generate} disabled={generating || goal.trim().length < 3} className="btn-primary mt-5 w-full disabled:opacity-60">
        {generating ? "Writing…" : out ? "Regenerate" : "Generate with Claude"}
      </button>
      {(out || generating) && (
        <>
          <textarea value={out} onChange={(e) => { setOut(e.target.value); setSaved(false); }} rows={7}
            placeholder="Claude is writing…" readOnly={generating}
            className="input mt-5 resize-none leading-relaxed" />
          {channel === "SMS" && !failed && <p className="mt-1 text-right text-xs muted">{out.length}/160</p>}
          <button onClick={save} disabled={generating || saving || saved || failed || !out.trim()} className="btn-ghost mt-3 w-full disabled:opacity-50">
            {saved ? "Saved as draft ✓" : saving ? "Saving…" : "Save as draft"}
          </button>
        </>
      )}
    </div>
  );
}
