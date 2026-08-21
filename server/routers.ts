import { z } from "zod";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { createSessionToken, SESSION_COOKIE } from "./_core/context";
import { getUserByUsername } from "./db";
import { verifyPassword } from "./passwordAuth";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import {
  createTopic,
  deleteTopic,
  getRun,
  getStoryBySlug,
  listRuns,
  listSources,
  listStories,
  listTopics,
  seedNewsWorkspace,
  updateSource,
  createSource,
  updateTopic,
} from "./db";
import { executeNewsUpdate } from "./pipeline";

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

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    login: publicProcedure.input(z.object({ username: z.string().min(1).max(100), password: z.string().min(1).max(200) })).mutation(async ({ input, ctx }) => {
      const account = await getUserByUsername(input.username);
      if (!account?.passwordHash || account.role !== "admin" || !(await verifyPassword(input.password, account.passwordHash))) throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid username or password" });
      const token = await createSessionToken(account.openId);
      ctx.res.cookie(SESSION_COOKIE, token, { httpOnly: true, secure: true, sameSite: "none", path: "/", maxAge: 30 * 24 * 60 * 60 * 1000 });
      return { success: true, user: account } as const;
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: true, sameSite: "none", path: "/", maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  workspace: router({
    bootstrap: publicProcedure.mutation(async () => {
      await seedNewsWorkspace();
      return { success: true };
    }),
    overview: publicProcedure.query(async () => {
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
    stories: publicProcedure.query(() => listStories()),
    story: publicProcedure.input(z.object({ slug: z.string() })).query(({ input }) => getStoryBySlug(input.slug)),
    topics: publicProcedure.query(() => listTopics()),
    sources: publicProcedure.query(() => listSources()),
    createSource: publicProcedure.input(z.object({ name: z.string().min(2), url: z.string().url(), type: z.enum(["rss", "atom", "discovery", "official", "specialist", "local"]), country: z.string().min(2), language: z.string().min(2) })).mutation(({ input }) => createSource(input)),
    updateSource: publicProcedure.input(z.object({ id: z.number().int(), patch: z.object({ name: z.string().min(2).optional(), url: z.string().url().optional(), type: z.enum(["rss", "atom", "discovery", "official", "specialist", "local"]).optional(), country: z.string().min(2).optional(), language: z.string().min(2).optional() }) })).mutation(({ input }) => updateSource(input.id, input.patch)),
    runs: publicProcedure.query(() => listRuns()),
    createTopic: publicProcedure.input(topicInput).mutation(({ input }) => createTopic(input)),
    updateTopic: publicProcedure.input(z.object({ id: z.number().int(), patch: topicInput.partial() })).mutation(({ input }) => updateTopic(input.id, input.patch)),
    deleteTopic: publicProcedure.input(z.object({ id: z.number().int() })).mutation(({ input }) => deleteTopic(input.id)),
    toggleTopic: publicProcedure.input(z.object({ id: z.number().int(), active: z.boolean() })).mutation(({ input }) => updateTopic(input.id, { active: input.active })),
    toggleSource: publicProcedure.input(z.object({ id: z.number().int(), active: z.boolean() })).mutation(({ input }) => updateSource(input.id, { active: input.active, status: input.active ? "untested" : "offline" })),
    runUpdate: publicProcedure.input(z.object({ type: z.enum(["automatic", "manual"]).default("manual") })).mutation(({ input }) => executeNewsUpdate(input.type)),
    run: publicProcedure.input(z.object({ id: z.number().int() })).query(({ input }) => getRun(input.id)),
  }),
});

export type AppRouter = typeof appRouter;
