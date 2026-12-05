"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Building2, CalendarClock, CheckCircle2, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const examples = [
  { name: "Northstar Analytics", category: "Analytics", spend: 24000, renewal: "In 42 days" },
  { name: "Acme Cloud", category: "Infrastructure", spend: 18000, renewal: "In 76 days" },
  { name: "Atlas Workspace", category: "Productivity", spend: 9600, renewal: "In 120 days" },
];

type TrialVendor = { name: string; category: string; spend: number; renewal: string };

export default function TrialPage() {
  const [name, setName] = useState("");
  const [spend, setSpend] = useState("");
  const [vendor, setVendor] = useState<TrialVendor | null>(null);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [aiError, setAiError] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const total = examples.reduce((sum, item) => sum + item.spend, 0) + (vendor?.spend ?? 0);
  const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

  function addVendor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(spend);
    if (!name.trim() || !Number.isFinite(amount) || amount < 0 || vendor) return;
    setVendor({ name: name.trim(), category: "Your example", spend: amount, renewal: "Not set" });
    setName("");
    setSpend("");
  }

  async function askDemo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (asking || !question.trim() || remaining === 0) return;
    setAsking(true);
    setAiError("");
    setAnswer("");
    try {
      const response = await fetch("/api/trial", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question }) });
      const data = await response.json();
      if (typeof data.remaining === "number") setRemaining(data.remaining);
      if (!response.ok) throw new Error(data.error || "The AI demo is unavailable.");
      setAnswer(data.answer);
    } catch (error) {
      setAiError(error instanceof Error ? error.message : "The AI demo is unavailable.");
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-sm text-white">VL</span>
            VendorLens
          </Link>
          <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900">Sign in <span aria-hidden="true">→</span></Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900"><ArrowLeft className="h-4 w-4" /> Back to home</Link>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700"><Sparkles className="h-3.5 w-3.5" /> Interactive demo</p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">A clearer view of your vendors.</h1>
            <p className="mt-3 max-w-2xl leading-relaxed text-slate-500">Explore a sample workspace and add one vendor to see how your spend comes together. No account needed.</p>
          </div>
          <Link href="/login?signup=1" className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-medium text-white hover:bg-slate-800">Create an account <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="mt-8 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-relaxed text-blue-800">This demo uses fictional data. Your addition stays on this page and is cleared when you leave or refresh; it won’t transfer to an account.</div>
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="ask-heading">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 id="ask-heading" className="font-semibold">Ask about the sample portfolio</h2><p className="mt-1 text-sm text-slate-500">Try up to two AI questions about the three fictional vendors. Your added vendor is not included.</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">{remaining === null ? "Up to 2 questions" : `${remaining} ${remaining === 1 ? "question" : "questions"} left`}</span></div>
          <form onSubmit={askDemo} className="mt-4 flex flex-col gap-3 sm:flex-row"><label htmlFor="trial-question" className="sr-only">Question about the sample portfolio</label><Input id="trial-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Which vendor renews first?" maxLength={400} required disabled={asking || remaining === 0} /><Button type="submit" disabled={asking || remaining === 0}>{asking ? "Thinking..." : "Ask AI"}</Button></form>
          {answer && <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm leading-relaxed text-slate-700" aria-live="polite">{answer}</p>}
          {aiError && <p className="mt-4 text-sm text-red-700" role="alert">{aiError}</p>}
          {remaining === 0 && <p className="mt-4 text-sm text-slate-600">Want to keep going? <Link href="/login?signup=1" className="font-semibold text-blue-700 hover:underline">Create an account</Link> to use VendorLens with your own data.</p>}
        </section>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><Building2 className="mb-4 h-5 w-5 text-blue-600" /><p className="text-sm text-slate-500">Vendors</p><p className="mt-1 text-3xl font-semibold">{examples.length + (vendor ? 1 : 0)}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><span className="mb-4 flex h-5 items-center text-lg font-semibold text-violet-600">$</span><p className="text-sm text-slate-500">Annual spend</p><p className="mt-1 text-3xl font-semibold">{money(total)}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><CalendarClock className="mb-4 h-5 w-5 text-amber-600" /><p className="text-sm text-slate-500">Next sample renewal</p><p className="mt-1 text-3xl font-semibold">42 days</p></div>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white" aria-labelledby="vendors-heading">
            <div className="border-b border-slate-100 p-5"><h2 id="vendors-heading" className="font-semibold">Vendor overview</h2><p className="mt-1 text-sm text-slate-500">A snapshot of your sample portfolio.</p></div>
            <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-medium">Vendor</th><th className="px-5 py-3 font-medium">Annual spend</th><th className="px-5 py-3 font-medium">Renewal</th></tr></thead><tbody className="divide-y divide-slate-100">{[...examples, ...(vendor ? [vendor] : [])].map((item) => <tr key={item.name}><td className="px-5 py-4"><div className="font-medium">{item.name}</div><div className="mt-1 text-xs text-slate-500">{item.category}</div></td><td className="whitespace-nowrap px-5 py-4">{money(item.spend)}</td><td className="whitespace-nowrap px-5 py-4 text-slate-500">{item.renewal}</td></tr>)}</tbody></table></div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5" aria-labelledby="add-heading">
            {vendor ? <div><CheckCircle2 className="h-6 w-6 text-emerald-600" /><h2 id="add-heading" className="mt-4 font-semibold">Your vendor is in the overview</h2><p className="mt-2 text-sm leading-relaxed text-slate-500">You’ve added the one vendor available in this demo. Create an account to start using VendorLens with your own data.</p><Link href="/login?signup=1" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:underline">Create an account <ArrowRight className="h-4 w-4" /></Link></div> : <><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Plus className="h-5 w-5" /></div><h2 id="add-heading" className="mt-4 font-semibold">Add a vendor</h2><p className="mt-1 text-sm leading-relaxed text-slate-500">Try adding one of your own to the sample overview.</p><form onSubmit={addVendor} className="mt-5 space-y-4"><div><label htmlFor="trial-name" className="mb-1.5 block text-sm font-medium text-slate-700">Vendor name</label><Input id="trial-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Figma" maxLength={80} required /></div><div><label htmlFor="trial-spend" className="mb-1.5 block text-sm font-medium text-slate-700">Annual spend (USD)</label><Input id="trial-spend" type="number" min="0" max="1000000000" step="0.01" value={spend} onChange={(event) => setSpend(event.target.value)} placeholder="e.g. 12000" required /></div><Button type="submit" className="w-full"><Plus className="h-4 w-4" /> Add to overview</Button></form></>}
          </section>
        </div>
      </main>
    </div>
  );
}
