"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, Send, User } from "lucide-react";
import { api } from "@/lib/client";
import { Btn, cx, inputCls } from "./ui";

type Msg = { role: "user" | "assistant"; content: string };
const SUGGESTIONS = ["Which skills should I learn for a Data Analyst role?", "How can I get placed in Google?", "What should I prepare for TCS?", "How do I improve my resume?", "Which companies match my skills?", "What should I learn next?"];

export function MentorChat({ tall }: { tall?: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>([{ role: "assistant", content: "Hi! I'm your SMVEC AI Career Mentor. I use your profile, resume and roadmap (if you've added them) to give personalised guidance. What would you like to work on?" }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy]);

  async function send(t: string) {
    const content = t.trim();
    if (!content || busy) return;
    const next = [...msgs, { role: "user" as const, content }];
    setMsgs(next);
    setText("");
    setBusy(true);
    try {
      const r = await api<{ reply: string }>("/api/mentor", { method: "POST", json: { messages: next.slice(-10) } });
      setMsgs([...next, { role: "assistant", content: r.reply }]);
    } catch (e) {
      setMsgs([...next, { role: "assistant", content: `Sorry, something went wrong: ${(e as Error).message}` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className={cx("flex-1 space-y-3 overflow-y-auto pr-1", tall ? "min-h-[420px]" : "")}>
        {msgs.map((m, i) => (
          <div key={i} className={cx("flex gap-2", m.role === "user" && "flex-row-reverse")}>
            <div className={cx("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full", m.role === "user" ? "bg-violet-500/30" : "grad-bg")}>
              {m.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
            </div>
            <div className={cx("max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm leading-relaxed", m.role === "user" ? "bg-blue-600/30 text-white" : "bg-white/6 text-slate-200")} style={m.role === "assistant" ? { background: "rgba(255,255,255,0.06)" } : undefined}>
              {m.content}
            </div>
          </div>
        ))}
        {busy && <div className="pl-9 text-xs text-slate-500">Mentor is thinking…</div>}
        <div ref={end} />
      </div>
      {msgs.length < 3 && (
        <div className="my-3 flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => send(s)} className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-blue-400/50 hover:text-white">
              {s}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="mt-3 flex gap-2">
        <input className={inputCls} placeholder="Ask your career mentor…" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} />
        <Btn type="submit" disabled={busy || !text.trim()}><Send className="h-4 w-4" /></Btn>
      </form>
    </div>
  );
}
