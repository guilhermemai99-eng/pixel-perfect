import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { generateRemediationPlan } from "@/lib/security-triage.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/dev/security")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Security triage · PULSE" },
      { name: "description", content: "Describe a critical security flaw and get AI-prioritized remediation steps." },
      { property: "og:title", content: "Security triage · PULSE" },
      { property: "og:description", content: "Describe a critical security flaw and get AI-prioritized remediation steps." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SecurityTriage,
});

function SecurityTriage() {
  const generate = useServerFn(generateRemediationPlan);
  const [form, setForm] = useState({ title: "", severity: "critical", component: "", details: "" });
  const [plan, setPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setPlan(null);
    try {
      const res = await generate({ data: form });
      setPlan(res.plan);
      setError(res.error);
    } catch (err) {
      setError((err as Error).message || "Something went wrong. Make sure you are signed in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 space-y-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Security triage</h1>
        <p className="text-muted-foreground">
          Describe a critical security flaw. AI will return prioritized steps to fix it.
        </p>
      </header>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={form.title} onChange={set("title")} placeholder="e.g. Avatars downloadable without auth" required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="severity">Severity</Label>
            <select id="severity" value={form.severity} onChange={set("severity")}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="component">Affected component</Label>
            <Input id="component" value={form.component} onChange={set("component")} placeholder="e.g. storage bucket, /api/avatars" />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="details">Details</Label>
          <Textarea id="details" rows={8} value={form.details} onChange={set("details")}
            placeholder="What happens, how to reproduce, what data is exposed…" required />
        </div>
        <Button type="submit" disabled={loading}>{loading ? "Generating plan…" : "Generate fix plan"}</Button>
      </form>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {plan && (
        <section className="rounded-lg border border-border bg-card p-5">
          <h2 className="mb-3 text-xl font-semibold">Remediation plan</h2>
          <div className="whitespace-pre-wrap text-sm leading-relaxed">{plan}</div>
        </section>
      )}
    </main>
  );
}
