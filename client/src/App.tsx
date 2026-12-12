import { useCallback, useEffect, useMemo, useState } from "react";
import { Router as WouterRouter, useLocation } from "wouter";
import { useBrowserLocation } from "wouter/use-browser-location";
import { useHashLocation } from "wouter/use-hash-location";
import { trpc } from "@/lib/trpc";
import { isNative, missingApiBase, setToken } from "@/lib/native";
import { UpdateBanner } from "./verifeed/components/AppUpdates";
import ErrorBoundary from "./components/ErrorBoundary";
import { LayoutShell } from "./verifeed/components/LayoutShell";
import { OfflineIndicator, ToastContainer } from "./verifeed/components/ui";
import { LoginScreen } from "./verifeed/screens/LoginScreen";
import { OverviewScreen } from "./verifeed/screens/OverviewScreen";
import { StoriesScreen } from "./verifeed/screens/StoriesScreen";
import { StoryDetailScreen } from "./verifeed/screens/StoryDetailScreen";
import { TopicsScreen } from "./verifeed/screens/TopicsScreen";
import { SourcesScreen } from "./verifeed/screens/SourcesScreen";
import { RunHistoryScreen } from "./verifeed/screens/RunHistoryScreen";
import { AdminScreen } from "./verifeed/screens/AdminScreen";
import { SettingsScreen } from "./verifeed/screens/SettingsScreen";
import { NotFoundScreen } from "./verifeed/screens/NotFoundScreen";
import type { RouteKey, Source, ThemeMode, ToastMessage, ToastVariant, Topic } from "./verifeed/types";
import { languageName, sourceTypeToApi, toChecklist, toRun, toSource, toStory, toTopic } from "./verifeed/adapters";

const STORAGE_KEY_THEME = "verifeed_theme";

function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try { return localStorage.getItem(STORAGE_KEY_THEME) === "dark" ? "dark" : "light"; } catch { return "light"; }
  });
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try { localStorage.setItem(STORAGE_KEY_THEME, theme); } catch { /* ignore */ }
  }, [theme]);
  return { theme, toggleTheme: () => setTheme(prev => (prev === "light" ? "dark" : "light")) };
}

function parseRoute(path: string): { route: RouteKey; storyId: string | null } {
  const clean = path.replace(/\/+$/, "") || "/";
  if (clean === "/") return { route: "overview", storyId: null };
  if (clean === "/topics") return { route: "topics", storyId: null };
  if (clean === "/stories") return { route: "stories", storyId: null };
  if (clean.startsWith("/stories/")) return { route: "story-detail", storyId: decodeURIComponent(clean.slice("/stories/".length)) };
  if (clean === "/sources") return { route: "sources", storyId: null };
  if (clean === "/runs") return { route: "run-history", storyId: null };
  if (clean === "/settings") return { route: "settings", storyId: null };
  if (clean === "/admin") return { route: "admin", storyId: null };
  return { route: "not-found", storyId: null };
}

function routePath(route: RouteKey, storyId?: string): string {
  switch (route) {
    case "overview": return "/";
    case "run-history": return "/runs";
    case "story-detail": return storyId ? `/stories/${encodeURIComponent(storyId)}` : "/stories";
    case "not-found": return "/404";
    default: return `/${route}`;
  }
}

function errorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : "Something went wrong. Try again.";
}

function Workspace() {
  const [location, setLocation] = useLocation();
  const { route: activeRoute, storyId } = parseRoute(location);
  const utils = trpc.useUtils();

  const { theme, toggleTheme } = useTheme();

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const addToast = useCallback((title: string, description?: string, variant: ToastVariant = "info") => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts(prev => [...prev.slice(-3), { id, title, description, variant }]);
    window.setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4500);
  }, []);
  const dismissToast = useCallback((id: string) => setToasts(prev => prev.filter(t => t.id !== id)), []);
  const fail = (title: string) => (error: unknown) => addToast(title, errorMessage(error), "error");

  const navigate = useCallback((route: RouteKey, id?: string) => {
    setLocation(routePath(route, id));
    window.scrollTo({ top: 0 });
  }, [setLocation]);

  // ---- Auth
  const me = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnWindowFocus: false });
  const logoutMutation = trpc.auth.logout.useMutation();
  const signedIn = Boolean(me.data);

  const handleSignOut = async () => {
    try { await logoutMutation.mutateAsync(); } catch { /* sign out locally anyway */ }
    setToken(null);
    utils.auth.me.setData(undefined, null);
    await utils.auth.me.invalidate();
    utils.workspace.invalidate();
  };

  const updateAccount = trpc.account.update.useMutation();
  const handleUpdateAccount = async (change: { currentPassword: string; username?: string; newPassword?: string }) => {
    const result = await updateAccount.mutateAsync({ ...change, includeToken: isNative() });
    if (isNative() && result.token) setToken(result.token);
    await utils.auth.me.invalidate();
    addToast("Saved", change.newPassword ? "Password changed. Other devices are signed out." : `Username changed to ${result.username}. Other devices are signed out.`, "success");
  };

  // ---- Data (only fetched once signed in)
  const q = { enabled: signedIn, retry: false, refetchOnWindowFocus: false } as const;
  const storiesQ = trpc.workspace.storyCards.useQuery(undefined, q);
  const topicsQ = trpc.workspace.topicsWithStats.useQuery(undefined, q);
  const sourcesQ = trpc.workspace.sources.useQuery(undefined, q);
  const runsQ = trpc.workspace.runs.useQuery(undefined, q);
  const deploymentQ = trpc.workspace.deployment.useQuery(undefined, q);

  const textQ = trpc.workspace.storyText.useQuery({ slug: storyId ?? "" }, { ...q, enabled: signedIn && activeRoute === "story-detail" && Boolean(storyId), staleTime: Infinity });

  const stories = useMemo(() => (storiesQ.data ?? []).map(toStory), [storiesQ.data]);
  const topics = useMemo(() => (topicsQ.data ?? []).map(toTopic), [topicsQ.data]);
  const sources = useMemo(() => (sourcesQ.data ?? []).map(toSource), [sourcesQ.data]);
  const runs = useMemo(() => (runsQ.data ?? []).map(toRun), [runsQ.data]);
  const checklist = useMemo(() => toChecklist(deploymentQ.data), [deploymentQ.data]);

  const refreshAll = () => utils.workspace.invalidate();

  // ---- Run
  const [runAlreadyInProgressNotice, setRunAlreadyInProgressNotice] = useState(false);
  const [lastRunSuccessNotice, setLastRunSuccessNotice] = useState<string | null>(null);
  const runMutation = trpc.workspace.runUpdate.useMutation({
    onSuccess: result => {
      refreshAll();
      if (result.status === "locked") {
        setRunAlreadyInProgressNotice(true);
        addToast("Run already in progress", "Wait for the active run to finish.", "warning");
        return;
      }
      setRunAlreadyInProgressNotice(false);
      if (result.newStories || result.addedSources) {
        const stories = `${result.newStories} new ${result.newStories === 1 ? "story" : "stories"}`;
        const added = result.addedSources ? ` and ${result.addedSources} extra source link${result.addedSources === 1 ? "" : "s"} on existing stories` : "";
        setLastRunSuccessNotice(`Update completed: ${stories}${added}.`);
        addToast("Update completed", `${stories} saved.`, "success");
      } else {
        setLastRunSuccessNotice(result.articleCount === 0 ? "Update completed: no new articles were fetched. Check that live ingestion is enabled and the sources are healthy." : "Update completed: nothing new to add.");
        addToast("Update completed", "No new stories this time.", "info");
      }
    },
    onError: fail("Run failed"),
  });
  const handleUpdateNow = () => {
    if (runMutation.isPending) { setRunAlreadyInProgressNotice(true); addToast("Run already in progress", "Wait for the active run to finish.", "warning"); return; }
    setRunAlreadyInProgressNotice(false);
    setLastRunSuccessNotice(null);
    addToast("Run started", "Fetching sources and checking for similar coverage.", "info");
    runMutation.mutate({ type: "manual" });
  };

  const reseed = trpc.workspace.bootstrap.useMutation({
    onSuccess: () => { refreshAll(); addToast("Workspace re-seeded", "Missing starter topics and sources were added.", "success"); },
    onError: fail("Re-seed failed"),
  });

  // ---- Topics
  const afterSave = (title: string, description: string) => () => { refreshAll(); addToast(title, description, "success"); };
  const createTopic = trpc.workspace.createTopic.useMutation({ onError: fail("Could not create topic") });
  const updateTopic = trpc.workspace.updateTopic.useMutation({ onError: fail("Could not save topic") });
  const toggleTopic = trpc.workspace.toggleTopic.useMutation({ onSuccess: refreshAll, onError: fail("Could not update topic") });
  const deleteTopic = trpc.workspace.deleteTopic.useMutation({ onSuccess: afterSave("Topic deleted", "Topic removed from configuration."), onError: fail("Could not delete topic") });

  const handleSaveTopic = async (payload: Omit<Topic, "id" | "storiesMatchedCount" | "lastMatchedAt">, editingId?: string) => {
    const fields = {
      name: payload.name, description: payload.description, keywords: payload.keywords.join(", "), exclusions: payload.exclusions.join(", "),
      languages: payload.languages.map(languageName).join(", "), regions: payload.regions.join(", "), priority: payload.priority, articleLimit: payload.storiesPerRun,
    };
    try {
      if (editingId) {
        await updateTopic.mutateAsync({ id: Number(editingId), patch: fields });
        const current = topics.find(t => t.id === editingId);
        if (current && current.active !== payload.active) await toggleTopic.mutateAsync({ id: Number(editingId), active: payload.active });
        afterSave("Topic updated", `"${payload.name}" saved.`)();
      } else {
        const created = await createTopic.mutateAsync(fields);
        if (created && !payload.active) await toggleTopic.mutateAsync({ id: created.id, active: false });
        afterSave("Topic created", `"${payload.name}" added.`)();
      }
    } catch { /* toast shown by the mutation */ }
  };

  // ---- Sources
  const createSource = trpc.workspace.createSource.useMutation({ onError: fail("Could not add source") });
  const updateSource = trpc.workspace.updateSource.useMutation({ onError: fail("Could not save source") });
  const toggleSource = trpc.workspace.toggleSource.useMutation({ onSuccess: refreshAll, onError: fail("Could not update source") });
  const deleteSource = trpc.workspace.deleteSource.useMutation({ onSuccess: afterSave("Source removed", "Source removed from polling."), onError: fail("Could not remove source") });

  const handleSaveSource = async (payload: Omit<Source, "id" | "health" | "lastRetrievedAt" | "failureCount">, editingId?: string) => {
    const fields = { name: payload.name, url: payload.url, type: sourceTypeToApi(payload.type), country: payload.country || "Global", language: languageName(payload.language) };
    try {
      if (editingId) {
        await updateSource.mutateAsync({ id: Number(editingId), patch: { ...fields } });
        const current = sources.find(s => s.id === editingId);
        if (current && current.active !== payload.active) await toggleSource.mutateAsync({ id: Number(editingId), active: payload.active });
        afterSave("Source updated", `"${payload.name}" saved.`)();
      } else {
        const created = await createSource.mutateAsync(fields);
        if (created && !payload.active) await toggleSource.mutateAsync({ id: created.id, active: false });
        afterSave("Source added", `"${payload.name}" will be fetched on the next run.`)();
      }
    } catch { /* toast shown by the mutation */ }
  };

  const retry = (query: { refetch: () => unknown }) => () => { query.refetch(); };

  const currentStory = stories.find(s => s.id === storyId);

  return (
    <>
      <LayoutShell
        activeRoute={activeRoute}
        onNavigate={r => navigate(r)}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignOut={handleSignOut}
        adminUsername={me.data?.username ?? me.data?.name ?? "admin"}
      >
        <UpdateBanner />
        {activeRoute === "overview" && (
          <OverviewScreen
            stories={stories} topics={topics} sources={sources} runs={runs}
            isRunningUpdate={runMutation.isPending}
            runAlreadyInProgressNotice={runAlreadyInProgressNotice}
            lastRunSuccessNotice={lastRunSuccessNotice}
            previewLoading={storiesQ.isLoading || topicsQ.isLoading}
            onUpdateNow={handleUpdateNow}
            onOpenStory={id => navigate("story-detail", id)}
            onNavigateStories={() => navigate("stories")}
            onNavigateTopics={() => navigate("topics")}
            onNavigateRuns={() => navigate("run-history")}
            onReseedWorkspace={() => reseed.mutate()}
          />
        )}
        {activeRoute === "stories" && (
          <StoriesScreen
            stories={stories} topics={topics}
            previewLoading={storiesQ.isLoading} previewError={storiesQ.isError} onRetryError={retry(storiesQ)}
            onOpenStory={id => navigate("story-detail", id)} onUpdateNow={handleUpdateNow}
          />
        )}
        {activeRoute === "story-detail" && (
          <StoryDetailScreen
            story={storiesQ.isLoading ? undefined : currentStory}
            fullText={textQ.data?.status === "ok" ? textQ.data.text : null}
            textState={textQ.isLoading ? "loading" : textQ.data?.status ?? "unavailable"}
            onBack={() => navigate("stories")}
          />
        )}
        {activeRoute === "topics" && (
          <TopicsScreen
            topics={topics} previewLoading={topicsQ.isLoading} previewError={topicsQ.isError} onRetryError={retry(topicsQ)}
            onToggleActive={(id, active) => toggleTopic.mutate({ id: Number(id), active })}
            onSaveTopic={handleSaveTopic}
            onDeleteTopic={id => deleteTopic.mutate({ id: Number(id) })}
          />
        )}
        {activeRoute === "sources" && (
          <SourcesScreen
            sources={sources} previewLoading={sourcesQ.isLoading} previewError={sourcesQ.isError} onRetryError={retry(sourcesQ)}
            onToggleActive={(id, active) => toggleSource.mutate({ id: Number(id), active })}
            onSaveSource={handleSaveSource}
            onDeleteSource={id => deleteSource.mutate({ id: Number(id) })}
          />
        )}
        {activeRoute === "run-history" && (
          <RunHistoryScreen
            runs={runs} previewLoading={runsQ.isLoading} previewError={runsQ.isError} onRetryError={retry(runsQ)} onUpdateNow={handleUpdateNow}
          />
        )}
        {activeRoute === "settings" && (
          <SettingsScreen
            checklist={checklist} checklistLoading={deploymentQ.isLoading}
            theme={theme} onToggleTheme={toggleTheme}
            onReseedWorkspace={() => reseed.mutate()}
          />
        )}
        {activeRoute === "admin" && (
          <AdminScreen username={me.data?.username ?? ""} onUpdate={handleUpdateAccount} onSignOut={handleSignOut} />
        )}
        {activeRoute === "not-found" && (
          <NotFoundScreen onGoHome={() => navigate("overview")} onGoStories={() => navigate("stories")} />
        )}
      </LayoutShell>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      <OfflineIndicator />
    </>
  );
}

function Gate() {
  const me = trpc.auth.me.useQuery(undefined, { retry: false, refetchOnWindowFocus: false });
  const utils = trpc.useUtils();
  const login = trpc.auth.login.useMutation();
  const { theme, toggleTheme } = useTheme();

  if (me.isLoading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-[#5E5C56] dark:text-[#9CA3AF]">Loading…</div>;
  }
  if (!me.data) {
    return (
      <LoginScreen
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignIn={async (username, password) => {
          if (missingApiBase()) throw new Error("This app build has no server address (VITE_API_BASE_URL).");
          const result = await login.mutateAsync({ username, password, includeToken: isNative() });
          if (isNative() && result.token) setToken(result.token);
          await utils.auth.me.invalidate();
        }}
      />
    );
  }
  return <Workspace />;
}

export default function App() {
  // The phone app serves local files, so it routes by hash (#/stories); the website uses normal paths.
  return (
    <ErrorBoundary>
      <WouterRouter hook={isNative() ? useHashLocation : useBrowserLocation}>
        <Gate />
      </WouterRouter>
    </ErrorBoundary>
  );
}
