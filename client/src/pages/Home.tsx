import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, ArrowUpRight, BookOpen, Clock3, RefreshCw, Rss, ShieldCheck, Sparkles, Tags } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";

function formatDate(value: Date | string | null | undefined) {
  if (!value) return "Not yet run";
  return new Date(value).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

const topicColors: Record<string, string> = {
  Bitcoin: "bg-orange-100 text-orange-700 border-orange-200",
  "Global Markets": "bg-sky-100 text-sky-700 border-sky-200",
  "Global Security / War": "bg-rose-100 text-rose-700 border-rose-200",
  Sweden: "bg-indigo-100 text-indigo-700 border-indigo-200",
};

export default function Home() {
  const { data, isLoading, refetch } = trpc.workspace.overview.useQuery();
  const runUpdate = trpc.workspace.runUpdate.useMutation({
    onSuccess: result => {
      if (result.status === "locked") toast.error("An update is already running.");
      else toast.success("Update complete. The living stories are refreshed.");
      refetch();
    },
    onError: error => toast.error(error.message),
  });
  const bootstrap = trpc.workspace.bootstrap.useMutation({ onSuccess: () => refetch() });

  if (isLoading || !data) {
    return <div className="p-8 text-muted-foreground">Loading intelligence workspace…</div>;
  }

  const lastRun = data.metrics.lastRun;
  return (
    <div className="min-h-screen bg-[#f7f8fb] -m-4 p-4 md:p-8">
      <div className="mx-auto max-w-[1400px] space-y-8">
        <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600"><Sparkles className="h-4 w-4" /> Signal desk</div>
            <h1 className="font-serif text-4xl tracking-tight text-slate-950 md:text-5xl">The morning brief, <span className="text-indigo-600">without the noise.</span></h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-slate-500">A living view of the stories shaping Bitcoin, markets, security, and Sweden — compared across sources and written for clarity.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-right shadow-sm"><div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Next scheduled run</div><div className="mt-1 font-mono text-sm font-semibold text-slate-800">Tomorrow · 07:00</div></div>
            <Button className="h-12 rounded-2xl bg-indigo-600 px-5 shadow-lg shadow-indigo-200 hover:bg-indigo-700" onClick={() => runUpdate.mutate({ type: "manual" })} disabled={runUpdate.isPending}><RefreshCw className={`mr-2 h-4 w-4 ${runUpdate.isPending ? "animate-spin" : ""}`} />Update now</Button>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          {[
            { label: "Active topics", value: data.metrics.activeTopics, icon: Tags, tone: "text-indigo-600 bg-indigo-50" },
            { label: "Healthy sources", value: data.metrics.healthySources || data.sources.length, icon: Rss, tone: "text-emerald-600 bg-emerald-50" },
            { label: "Live stories", value: data.metrics.activeStories, icon: BookOpen, tone: "text-amber-600 bg-amber-50" },
            { label: "Last run", value: lastRun ? formatDate(lastRun.finishedAt) : "Awaiting first run", icon: Clock3, tone: "text-slate-600 bg-slate-100" },
          ].map(item => <Card key={item.label} className="rounded-3xl border-slate-200/80 bg-white shadow-sm"><CardContent className="flex items-center justify-between p-5"><div><div className="text-xs font-semibold uppercase tracking-widest text-slate-400">{item.label}</div><div className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{item.value}</div></div><div className={`rounded-2xl p-3 ${item.tone}`}><item.icon className="h-5 w-5" /></div></CardContent></Card>)}
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <Card className="rounded-3xl border-slate-200/80 bg-white shadow-sm"><CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 px-6 py-5"><div><CardTitle className="text-lg text-slate-900">Latest intelligence</CardTitle><p className="mt-1 text-sm text-slate-500">Canonical stories, not duplicate headlines.</p></div><Link href="/stories" className="flex items-center text-sm font-semibold text-indigo-600 hover:text-indigo-700">View all <ArrowUpRight className="ml-1 h-4 w-4" /></Link></CardHeader><CardContent className="space-y-1 p-3">{data.stories.slice(0, 6).map(story => <Link key={story.id} href={`/stories/${story.slug}`} className="group flex items-start gap-4 rounded-2xl p-4 transition hover:bg-slate-50"><div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-500" /><div className="min-w-0 flex-1"><div className="mb-2 flex flex-wrap items-center gap-2"><Badge variant="outline" className={`rounded-full border text-[11px] ${topicColors[data.topics.find(topic => topic.id === story.topicId)?.name ?? ""] ?? "bg-slate-100 text-slate-600"}`}>{data.topics.find(topic => topic.id === story.topicId)?.name ?? "Topic"}</Badge><span className="text-xs text-slate-400">{formatDate(story.lastUpdatedAt)}</span></div><h3 className="font-semibold leading-6 text-slate-900 group-hover:text-indigo-700">{story.title}</h3><p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-500">{story.summary}</p></div><ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-indigo-600" /></Link>)}{data.stories.length === 0 && <div className="p-8 text-center text-sm text-slate-500">No stories yet. Run an update to begin.</div>}</CardContent></Card>

          <div className="space-y-6">
            <Card className="rounded-3xl border-indigo-100 bg-indigo-950 text-white shadow-xl shadow-indigo-100"><CardContent className="p-6"><div className="flex items-start justify-between"><div><div className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-300">Editorial lens</div><h2 className="mt-3 font-serif text-2xl">Compare first.<br />Conclude second.</h2></div><ShieldCheck className="h-6 w-6 text-indigo-300" /></div><p className="mt-5 text-sm leading-6 text-indigo-100">Every living story is built around confirmed facts, different accounts, context, and what remains uncertain.</p><Link href="/settings" className="mt-5 inline-flex items-center text-sm font-semibold text-white hover:text-indigo-200">Review editorial settings <ArrowUpRight className="ml-1 h-4 w-4" /></Link></CardContent></Card>
            <Card className="rounded-3xl border-slate-200/80 bg-white shadow-sm"><CardHeader className="px-6 pb-3 pt-6"><CardTitle className="text-lg text-slate-900">Topic pulse</CardTitle></CardHeader><CardContent className="space-y-4 px-6 pb-6">{data.topics.slice(0, 4).map(topic => <div key={topic.id}><div className="mb-2 flex items-center justify-between text-sm"><span className="font-medium text-slate-700">{topic.name}</span><span className="font-mono text-xs text-slate-400">Priority {topic.priority}</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-indigo-500" style={{ width: `${topic.priority}%` }} /></div></div>)}</CardContent></Card>
          </div>
        </section>

        <div className="flex items-center justify-between border-t border-slate-200 pt-5 text-xs text-slate-400"><span>Last completed run: {lastRun ? formatDate(lastRun.finishedAt) : "No run recorded"}</span><button className="font-semibold text-indigo-600 hover:text-indigo-700" onClick={() => bootstrap.mutate()}>Re-seed workspace</button></div>
      </div>
    </div>
  );
}
