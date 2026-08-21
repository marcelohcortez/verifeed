import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowUpRight, BookOpen, Search } from "lucide-react";
import { Link } from "wouter";
import { Input } from "@/components/ui/input";
import { useMemo, useState } from "react";

export default function Stories() {
  const { data: stories = [], isLoading } = trpc.workspace.stories.useQuery();
  const { data: topics = [] } = trpc.workspace.topics.useQuery();
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => stories.filter(story => story.title.toLowerCase().includes(query.toLowerCase()) || story.summary.toLowerCase().includes(query.toLowerCase())), [stories, query]);
  return <div className="min-h-screen bg-[#f7f8fb] -m-4 p-4 md:p-8"><div className="mx-auto max-w-6xl space-y-8"><header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><div className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Canonical coverage</div><h1 className="font-serif text-4xl text-slate-950">Stories</h1><p className="mt-2 text-slate-500">One living page per event, with new reporting layered above the original synthesis.</p></div><div className="relative w-full md:w-72"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search stories…" className="rounded-2xl border-slate-200 bg-white pl-9" /></div></header><div className="space-y-3">{isLoading ? <div className="text-slate-500">Loading stories…</div> : filtered.map(story => <Link key={story.id} href={`/stories/${story.slug}`}><Card className="group rounded-3xl border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg"><CardContent className="flex gap-5 p-6"><div className="mt-1 rounded-2xl bg-indigo-50 p-3 text-indigo-600"><BookOpen className="h-5 w-5" /></div><div className="min-w-0 flex-1"><div className="mb-2 flex flex-wrap items-center gap-2"><Badge variant="outline" className="rounded-full border-indigo-200 bg-indigo-50 text-indigo-700">{topics.find(topic => topic.id === story.topicId)?.name ?? "Topic"}</Badge><Badge variant="outline" className="rounded-full border-emerald-200 bg-emerald-50 text-emerald-700">{story.status}</Badge><span className="text-xs text-slate-400">{story.sourceCount} sources compared</span></div><h2 className="text-xl font-semibold text-slate-900 group-hover:text-indigo-700">{story.title}</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">{story.summary}</p></div><ArrowUpRight className="mt-2 h-5 w-5 shrink-0 text-slate-300 group-hover:text-indigo-600" /></CardContent></Card></Link>)}{!isLoading && filtered.length === 0 && <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">No stories match this search.</div>}</div></div></div>;
}
