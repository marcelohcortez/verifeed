import { serialize } from "cookie";
import { z } from "zod";
import { systemRouter } from "./_core/systemRouter.js";
import { adminProcedure, publicProcedure, router } from "./_core/trpc.js";
import { TRPCError } from "@trpc/server";
import { createSessionToken, SESSION_COOKIE } from "./_core/context.js";
import { getUserByUsername, updateAdminCredentials } from "./db.js";
import { hashPassword, verifyPassword } from "./passwordAuth.js";
import { reservePasswordAttempt } from "./_core/rateLimit.js";
import {
  createTopic,
  deleteTopic,
  getRun,
  getStoryBySlug,
  getOriginalArticleUrl,
  getSavedArticleText,
  saveArticleText,
  listRuns,
  deleteSource,
  getAdminUser,
  listSources,
  listStories,
  listStoryCards,
  listTopics,
  listTopicsWithStats,
  seedNewsWorkspace,
  updateSource,
  createSource,
  updateTopic,
} from "./db.js";
import { executeNewsUpdate } from "./pipeline.js";
import { fetchArticleText } from "./articleText.js";

const webUrl = z.string().url().refine(v => /^https?:\/\//i.test(v), "Use an http or https address");
const SOURCE_TYPES = ["rss", "atom", "discovery", "official", "specialist", "local", "scrape"] as const;

const topicInput = z.object({
  name: z.string().min(2).max(160),
  description: z.string().min(10),
  keywords: z.string().min(2),
  exclusions: z.string().default(""),
  languages: z.string().default("English"),
  regions: z.string().default("Global"),
  priority: z.number().int().min(0).max(100).default(50),
  articleLimit: z.number().int().min(1).max(30).default(8),
});

// Never send the password hash to the browser.
function withoutSecrets<T extends { passwordHash: string | null }>(user: T): Omit<T, "passwordHash"> {
  const { passwordHash: _omit, ...safe } = user;
  return safe;
}

// A well-formed hash that matches no password.
const NO_ACCOUNT_HASH = `scrypt$00000000000000000000000000000000$${"0".repeat(128)}`;

const SESSION_COOKIE_BASE = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" };

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => (opts.ctx.user ? withoutSecrets(opts.ctx.user) : null)),
    login: publicProcedure.input(z.object({ username: z.string().min(1).max(100), password: z.string().min(1).max(200), includeToken: z.boolean().optional() })).mutation(async ({ input, ctx }) => {
      const succeeded = await reservePasswordAttempt(ctx.clientAddress ?? "unknown");
      const account = await getUserByUsername(input.username);
      // Always run the password check, so response time does not reveal whether the username exists.
      const passwordOk = await verifyPassword(input.password, account?.passwordHash ?? NO_ACCOUNT_HASH);
      if (!account?.passwordHash || account.role !== "admin" || !passwordOk) throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid username or password" });
      await succeeded();
      const token = await createSessionToken(account.openId, account.passwordHash);
      ctx.res.setHeader("Set-Cookie", serialize(SESSION_COOKIE, token, { ...SESSION_COOKIE_BASE, maxAge: 30 * 24 * 60 * 60 }));
      return { success: true, user: withoutSecrets(account), token: input.includeToken ? token : undefined } as const;
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.setHeader("Set-Cookie", serialize(SESSION_COOKIE, "", { ...SESSION_COOKIE_BASE, maxAge: 0 }));
      return { success: true } as const;
    }),
  }),
  account: router({
    // Change the admin's username and/or password. The current password is always required.
    update: adminProcedure.input(z.object({
      currentPassword: z.string().min(1).max(200),
      username: z.string().trim().min(3, "Username needs at least 3 characters").max(50).regex(/^[A-Za-z0-9._-]+$/, "Use letters, numbers, dot, dash or underscore").optional(),
      newPassword: z.string().min(10, "New password needs at least 10 characters").max(200).optional(),
      includeToken: z.boolean().optional(),
    }).refine(v => v.username || v.newPassword, "Nothing to change")).mutation(async ({ input, ctx }) => {
      const user = ctx.user!;
      const succeeded = await reservePasswordAttempt(ctx.clientAddress ?? "unknown");
      if (!user.passwordHash || !(await verifyPassword(input.currentPassword, user.passwordHash))) throw new TRPCError({ code: "BAD_REQUEST", message: "Current password is incorrect" });
      await succeeded();
      const username = input.username ?? user.username!;
      const taken = username !== user.username ? await getUserByUsername(username) : undefined;
      if (taken && taken.id !== user.id) throw new TRPCError({ code: "CONFLICT", message: "That username is already taken" });
      const passwordHash = input.newPassword ? await hashPassword(input.newPassword) : user.passwordHash;
      await updateAdminCredentials(user.id, username, passwordHash);
      // Keep this device signed in with a fresh session; all older sessions stop working.
      const token = await createSessionToken(`password:${username}`, passwordHash);
      ctx.res.setHeader("Set-Cookie", serialize(SESSION_COOKIE, token, { ...SESSION_COOKIE_BASE, maxAge: 30 * 24 * 60 * 60 }));
      return { success: true, username, token: input.includeToken ? token : undefined } as const;
    }),
  }),
  // This is a single-admin personal tool: every workspace endpoint requires
  // the signed-in admin session, since the app is reachable from the public
  // internet once deployed.
  workspace: router({
    bootstrap: adminProcedure.mutation(async () => {
      await seedNewsWorkspace();
      return { success: true };
    }),
    overview: adminProcedure.query(async () => {
      const [topics, sources, stories, runs] = await Promise.all([listTopics(), listSources(), listStories(), listRuns()]);
      return {
        topics,
        sources,
        stories,
        runs,
        metrics: {
          activeTopics: topics.filter(topic => topic.active).length,
          healthySources: sources.filter(source => source.status === "healthy").length,
          activeStories: stories.filter(story => story.status !== "resolved").length,
          lastRun: runs[0] ?? null,
        },
      };
    }),
    stories: adminProcedure.query(() => listStories()),
    storyCards: adminProcedure.query(() => listStoryCards()),
    topicsWithStats: adminProcedure.query(() => listTopicsWithStats()),
    deployment: adminProcedure.query(async () => {
      const set = (name: string) => { const v = process.env[name]; return Boolean(v && !v.startsWith("mock_") && !v.startsWith("your-") && !v.startsWith("replace-")); };
      return {
        database: true,
        adminAccount: Boolean(await getAdminUser()),
        liveIngestion: process.env.ENABLE_LIVE_INGESTION === "true",
        scheduledJob: set("SCHEDULED_JOB_SECRET"),
      };
    }),
    story: adminProcedure.input(z.object({ slug: z.string() })).query(({ input }) => getStoryBySlug(input.slug)),
    // The original article's full text. The address is looked up from the story, never taken from the client.
    storyText: adminProcedure.input(z.object({ slug: z.string().max(200) })).query(async ({ input }) => {
      const url = await getOriginalArticleUrl(input.slug);
      if (!url) return { status: "unavailable" as const, text: "" };
      const saved = await getSavedArticleText(url);
      if (saved) return { status: "ok" as const, text: saved };
      const result = await fetchArticleText(url);
      if (result.status === "ok") await saveArticleText(url, result.text);
      return result;
    }),
    topics: adminProcedure.query(() => listTopics()),
    sources: adminProcedure.query(() => listSources()),
    createSource: adminProcedure.input(z.object({ name: z.string().min(2), url: webUrl, type: z.enum(SOURCE_TYPES), country: z.string().min(2), language: z.string().min(2) })).mutation(({ input }) => createSource(input)),
    updateSource: adminProcedure.input(z.object({ id: z.number().int(), patch: z.object({ name: z.string().min(2).optional(), url: webUrl.optional(), type: z.enum(SOURCE_TYPES).optional(), country: z.string().min(2).optional(), language: z.string().min(2).optional() }) })).mutation(({ input }) => updateSource(input.id, input.patch)),
    deleteSource: adminProcedure.input(z.object({ id: z.number().int() })).mutation(({ input }) => deleteSource(input.id)),
    runs: adminProcedure.query(() => listRuns()),
    createTopic: adminProcedure.input(topicInput).mutation(({ input }) => createTopic(input)),
    updateTopic: adminProcedure.input(z.object({ id: z.number().int(), patch: topicInput.partial() })).mutation(({ input }) => updateTopic(input.id, input.patch)),
    deleteTopic: adminProcedure.input(z.object({ id: z.number().int() })).mutation(({ input }) => deleteTopic(input.id)),
    toggleTopic: adminProcedure.input(z.object({ id: z.number().int(), active: z.boolean() })).mutation(({ input }) => updateTopic(input.id, { active: input.active })),
    toggleSource: adminProcedure.input(z.object({ id: z.number().int(), active: z.boolean() })).mutation(({ input }) => updateSource(input.id, { active: input.active, status: input.active ? "untested" : "offline" })),
    runUpdate: adminProcedure.input(z.object({ type: z.enum(["automatic", "manual"]).default("manual") })).mutation(({ input }) => executeNewsUpdate(input.type)),
    run: adminProcedure.input(z.object({ id: z.number().int() })).query(({ input }) => getRun(input.id)),
  }),
});

export type AppRouter = typeof appRouter;
