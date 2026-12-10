"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";
import { Btn, Card, ErrorBox, Field, inputCls, Notice } from "./ui";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      const r = await api<{ role?: string }>(`/api/auth/${mode}`, { method: "POST", json: mode === "login" ? { email, password } : { name, email, password } });
      router.push(r.role === "OFFICER" ? "/officer" : r.role === "ADMIN" ? "/admin" : "/dashboard");
      router.refresh();
    } catch (e2) {
      setErr((e2 as Error).message);
      setBusy(false);
    }
  }

  const demo = (em: string) => { setEmail(em); setPassword("Demo@1234"); };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2.5">
          <span className="grad-bg flex h-11 w-11 items-center justify-center rounded-xl text-lg font-bold text-white">S</span>
          <span className="text-left leading-tight"><span className="block font-bold text-white">SMVEC AI</span><span className="block text-[11px] text-slate-500">Resume and Placement AI</span></span>
        </Link>
        <Card>
          <h1 className="text-xl font-bold text-white">{mode === "login" ? "Welcome back" : "Create your student account"}</h1>
          <p className="mb-5 mt-1 text-sm text-slate-400">{mode === "login" ? "Log in to continue your placement preparation." : "Registration creates a student account. Placement officer and admin accounts are provisioned by an administrator."}</p>
          <form onSubmit={submit} className="space-y-3.5">
            {mode === "register" && <Field label="Full name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} /></Field>}
            <Field label="Email"><input type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></Field>
            <Field label="Password" hint={mode === "register" ? "Minimum 8 characters" : undefined}><input type="password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === "register" ? 8 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} /></Field>
            {mode === "register" && (
              <label className="flex items-start gap-2 text-xs text-slate-400">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required className="mt-0.5" />
                I understand my resume and profile data will be processed to provide analysis, and that I can delete my data at any time from Settings.
              </label>
            )}
            {err && <ErrorBox>{err}</ErrorBox>}
            <Btn type="submit" loading={busy} className="w-full">{mode === "login" ? "Log in" : "Create account"}</Btn>
          </form>
          <p className="mt-4 text-center text-sm text-slate-400">
            {mode === "login" ? <>New here? <Link href="/register" className="text-blue-300 hover:underline">Create an account</Link></> : <>Already registered? <Link href="/login" className="text-blue-300 hover:underline">Log in</Link></>}
          </p>
        </Card>
        {mode === "login" && (
          <div className="mt-4">
            <Notice tone="amber">
              <p className="mb-2 font-medium">Demo accounts (presentation only — password <code>Demo@1234</code>)</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="rounded-md bg-white/10 px-2 py-1 hover:bg-white/20" onClick={() => demo("student@smvec.demo")}>Student</button>
                <button type="button" className="rounded-md bg-white/10 px-2 py-1 hover:bg-white/20" onClick={() => demo("officer@smvec.demo")}>Placement Officer</button>
                <button type="button" className="rounded-md bg-white/10 px-2 py-1 hover:bg-white/20" onClick={() => demo("admin@smvec.demo")}>Administrator</button>
              </div>
            </Notice>
          </div>
        )}
      </div>
    </div>
  );
}
