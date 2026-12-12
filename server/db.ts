import { createClient, type Client } from "@libsql/client";
import { ENV } from "./_core/env.js";

export type Role = "user" | "admin";
export type SourceType = "rss" | "atom" | "discovery" | "official" | "specialist" | "local" | "scrape";
export type SourceStatus = "healthy" | "degraded" | "offline" | "untested";
export type StoryStatus = "developing" | "active" | "stable" | "resolved" | "uncertain";
export type RunType = "automatic" | "manual";
export type RunStatus = "queued" | "running" | "completed" | "partial" | "failed";

export type User = { id: number; openId: string; username: string | null; passwordHash: string | null; name: string | null; email: string | null; loginMethod: string | null; role: Role; createdAt: Date; updatedAt: Date; lastSignedIn: Date };
export type Topic = { id: number; name: string; slug: string; description: string; keywords: string; exclusions: string; languages: string; regions: string; priority: number; articleLimit: number; active: boolean; createdAt: Date; updatedAt: Date };
export type Source = { id: number; name: string; url: string; type: SourceType; country: string | null; language: string; active: boolean; lastRetrievedAt: Date | null; status: SourceStatus; failureCount: number; createdAt: Date; updatedAt: Date };
export type SourceArticle = { id: number; sourceId: number; title: string; canonicalUrl: string; urlHash: string; description: string | null; originalLanguage: string; publisher: string; publishedAt: Date | null; imageUrl: string | null; retrievedAt: Date };
export type Story = { id: number; topicId: number; slug: string; title: string; status: StoryStatus; summary: string; sourceCount: number; importanceScore: number; lastUpdatedAt: Date; createdAt: Date };
export type DigestRun = { id: number; slotKey: string; type: RunType; status: RunStatus; articleCount: number; storyCount: number; updatedStoryCount: number; errorCount: number; errorMessage: string | null; startedAt: Date | null; finishedAt: Date | null; createdAt: Date };

type Row = Record<string, unknown>;
const date = (value: unknown) => value == null ? null : new Date(typeof value === "number" ? value : String(value));
const num = (value: unknown) => Number(value ?? 0);
const bool = (value: unknown) => Boolean(value);
const user = (r: Row): User => ({ id: num(r.id), openId: String(r.openId), username: r.username == null ? null : String(r.username), passwordHash: r.passwordHash == null ? null : String(r.passwordHash), name: r.name == null ? null : String(r.name), email: r.email == null ? null : String(r.email), loginMethod: r.loginMethod == null ? null : String(r.loginMethod), role: String(r.role) as Role, createdAt: date(r.createdAt)!, updatedAt: date(r.updatedAt)!, lastSignedIn: date(r.lastSignedIn)! });
const topic = (r: Row): Topic => ({ id: num(r.id), name: String(r.name), slug: String(r.slug), description: String(r.description), keywords: String(r.keywords), exclusions: String(r.exclusions), languages: String(r.languages), regions: String(r.regions), priority: num(r.priority), articleLimit: num(r.articleLimit), active: bool(r.active), createdAt: date(r.createdAt)!, updatedAt: date(r.updatedAt)! });
const source = (r: Row): Source => ({ id: num(r.id), name: String(r.name), url: String(r.url), type: String(r.type) as SourceType, country: r.country == null ? null : String(r.country), language: String(r.language), active: bool(r.active), lastRetrievedAt: date(r.lastRetrievedAt), status: String(r.status) as SourceStatus, failureCount: num(r.failureCount), createdAt: date(r.createdAt)!, updatedAt: date(r.updatedAt)! });
const story = (r: Row): Story => ({ id: num(r.id), topicId: num(r.topicId), slug: String(r.slug), title: String(r.title), status: String(r.status) as StoryStatus, summary: String(r.summary), sourceCount: num(r.sourceCount), importanceScore: num(r.importanceScore), lastUpdatedAt: date(r.lastUpdatedAt)!, createdAt: date(r.createdAt)! });
const run = (r: Row): DigestRun => ({ id: num(r.id), slotKey: String(r.slotKey), type: String(r.type) as RunType, status: String(r.status) as RunStatus, articleCount: num(r.articleCount), storyCount: num(r.storyCount), updatedStoryCount: num(r.updatedStoryCount), errorCount: num(r.errorCount), errorMessage: r.errorMessage == null ? null : String(r.errorMessage), startedAt: date(r.startedAt), finishedAt: date(r.finishedAt), createdAt: date(r.createdAt)! });

let client: Client | null = null;
let initialized: Promise<void> | null = null;
export function getDb() {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL;
    const authToken = process.env.TURSO_AUTH_TOKEN;
    if (!url || !authToken) return null;
    client = createClient({ url, authToken });
  }
  return client;
}

export async function ensureSchema() {
  if (initialized) return initialized;
  const db = getDb();
  if (!db) throw new Error("Turso configuration is missing: TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are required");
  initialized = (async () => {
    const statements = [
      `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, openId TEXT NOT NULL UNIQUE, username TEXT UNIQUE, passwordHash TEXT, name TEXT, email TEXT, loginMethod TEXT, role TEXT NOT NULL DEFAULT 'user', createdAt INTEGER NOT NULL DEFAULT (unixepoch()*1000), updatedAt INTEGER NOT NULL DEFAULT (unixepoch()*1000), lastSignedIn INTEGER NOT NULL DEFAULT (unixepoch()*1000))`,
      `CREATE TABLE IF NOT EXISTS topics (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, description TEXT NOT NULL, keywords TEXT NOT NULL, exclusions TEXT NOT NULL, languages TEXT NOT NULL, regions TEXT NOT NULL, priority INTEGER NOT NULL DEFAULT 50, articleLimit INTEGER NOT NULL DEFAULT 8, active INTEGER NOT NULL DEFAULT 1, createdAt INTEGER NOT NULL DEFAULT (unixepoch()*1000), updatedAt INTEGER NOT NULL DEFAULT (unixepoch()*1000))`,
      `CREATE TABLE IF NOT EXISTS sources (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, url TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'rss', country TEXT, language TEXT NOT NULL DEFAULT 'English', active INTEGER NOT NULL DEFAULT 1, lastRetrievedAt INTEGER, status TEXT NOT NULL DEFAULT 'untested', failureCount INTEGER NOT NULL DEFAULT 0, createdAt INTEGER NOT NULL DEFAULT (unixepoch()*1000), updatedAt INTEGER NOT NULL DEFAULT (unixepoch()*1000))`,
      `CREATE TABLE IF NOT EXISTS sourceArticles (id INTEGER PRIMARY KEY AUTOINCREMENT, sourceId INTEGER NOT NULL, title TEXT NOT NULL, canonicalUrl TEXT NOT NULL, urlHash TEXT NOT NULL UNIQUE, description TEXT, originalLanguage TEXT NOT NULL DEFAULT 'English', publisher TEXT NOT NULL, publishedAt INTEGER, imageUrl TEXT, retrievedAt INTEGER NOT NULL DEFAULT (unixepoch()*1000))`,
      `CREATE TABLE IF NOT EXISTS stories (id INTEGER PRIMARY KEY AUTOINCREMENT, topicId INTEGER NOT NULL, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'developing', summary TEXT NOT NULL, sourceCount INTEGER NOT NULL DEFAULT 1, importanceScore INTEGER NOT NULL DEFAULT 50, lastUpdatedAt INTEGER NOT NULL DEFAULT (unixepoch()*1000), createdAt INTEGER NOT NULL DEFAULT (unixepoch()*1000))`,
      `CREATE TABLE IF NOT EXISTS storySources (id INTEGER PRIMARY KEY AUTOINCREMENT, storyId INTEGER NOT NULL, sourceArticleId INTEGER NOT NULL, relationship TEXT NOT NULL DEFAULT 'corroboration', createdAt INTEGER NOT NULL DEFAULT (unixepoch()*1000), UNIQUE(storyId, sourceArticleId))`,
      `CREATE TABLE IF NOT EXISTS storyVersions (id INTEGER PRIMARY KEY AUTOINCREMENT, storyId INTEGER NOT NULL, versionNumber INTEGER NOT NULL, whatHappened TEXT NOT NULL, whatIsConfirmed TEXT NOT NULL, differentAccounts TEXT NOT NULL, context TEXT NOT NULL, whatRemainsUncertain TEXT NOT NULL, referencesText TEXT NOT NULL, generatedAt INTEGER NOT NULL DEFAULT (unixepoch()*1000), UNIQUE(storyId, versionNumber))`,
      `CREATE TABLE IF NOT EXISTS storyUpdates (id INTEGER PRIMARY KEY AUTOINCREMENT, storyId INTEGER NOT NULL, updateDate INTEGER NOT NULL DEFAULT (unixepoch()*1000), content TEXT NOT NULL, sourceCount INTEGER NOT NULL DEFAULT 1, createdAt INTEGER NOT NULL DEFAULT (unixepoch()*1000))`,
      `CREATE TABLE IF NOT EXISTS "references" (id INTEGER PRIMARY KEY AUTOINCREMENT, storyId INTEGER NOT NULL, versionId INTEGER, sourceArticleId INTEGER, publisher TEXT NOT NULL, title TEXT NOT NULL, url TEXT NOT NULL, publishedAt INTEGER, createdAt INTEGER NOT NULL DEFAULT (unixepoch()*1000))`,
      `CREATE TABLE IF NOT EXISTS digestRuns (id INTEGER PRIMARY KEY AUTOINCREMENT, slotKey TEXT NOT NULL UNIQUE, type TEXT NOT NULL DEFAULT 'manual', status TEXT NOT NULL DEFAULT 'queued', articleCount INTEGER NOT NULL DEFAULT 0, storyCount INTEGER NOT NULL DEFAULT 0, updatedStoryCount INTEGER NOT NULL DEFAULT 0, errorCount INTEGER NOT NULL DEFAULT 0, errorMessage TEXT, startedAt INTEGER, finishedAt INTEGER, createdAt INTEGER NOT NULL DEFAULT (unixepoch()*1000))`,
      `CREATE TABLE IF NOT EXISTS articleTexts (url TEXT PRIMARY KEY, text TEXT NOT NULL, fetchedAt INTEGER NOT NULL DEFAULT (unixepoch()*1000))`,
      `CREATE TABLE IF NOT EXISTS loginAttempts (id INTEGER PRIMARY KEY AUTOINCREMENT, bucket TEXT NOT NULL, createdAt INTEGER NOT NULL)`,
      `CREATE INDEX IF NOT EXISTS idx_stories_updated ON stories(lastUpdatedAt DESC)`, `CREATE INDEX IF NOT EXISTS idx_articles_published ON sourceArticles(publishedAt DESC)`, `CREATE INDEX IF NOT EXISTS idx_runs_created ON digestRuns(createdAt DESC)`,
    ];
    await db.batch(statements.map(sql => ({ sql, args: [] })), "write");
  })().catch(error => { initialized = null; throw error; });
  return initialized;
}

const starterTopics = [
  ["Crypto", "crypto", "Bitcoin and broader crypto markets, regulation, adoption, network, and institutional developments.", "Bitcoin, BTC, Ethereum, crypto regulation, ETF, mining, blockchain, stablecoin, DeFi", "casino, meme coin", "English, Swedish", "Global", 90],
  ["Global Markets", "global-markets", "Equities, bonds, currencies, commodities, central banks, and macroeconomics.", "markets, stocks, bonds, inflation, interest rates, central bank, commodities", "sports, entertainment", "English, Swedish", "Global", 85],
  ["Global Security / War", "global-security-war", "Conflicts, defense, sanctions, terrorism, and geopolitical escalation.", "war, conflict, defense, sanctions, terrorism, NATO, military", "video game, film", "English, Swedish", "Global", 95],
  ["Technology", "technology", "Enterprise IT, consumer tech, software, cloud, and hardware developments.", "technology, software, hardware, IT, cloud computing, data center, enterprise tech, gadgets", "celebrity gossip", "English", "Global", 75],
  ["Artificial Intelligence", "artificial-intelligence", "AI models, tools, research, and industry developments.", "AI, artificial intelligence, machine learning, LLM, OpenAI, Anthropic, generative AI, neural network", "", "English", "Global", 85],
  ["Cybersecurity", "cybersecurity", "Hacking, data breaches, vulnerabilities, and defensive security news.", "cybersecurity, hacking, data breach, malware, ransomware, vulnerability, cyber attack, CVE, exploit, phishing", "", "English", "Global", 85],
  ["Global", "global-news", "General world news, diplomacy, and international affairs not covered by the other global topics.", "world news, diplomacy, elections, international relations, United Nations, G7", "sports, entertainment", "English", "Global", 70],
  ["Europe", "europe", "European Union policy, economy, and politics.", "European Union, EU policy, Brussels, European Parliament, eurozone, European economy", "", "English", "Europe", 75],
  ["Brazil", "brazil", "Brazilian politics, economy, and society.", "Brazil, Brasilia, Brazilian economy, Brazilian politics, Brazilian government", "", "English, Portuguese", "Brazil", 75],
  ["Portugal", "portugal", "Portuguese politics, economy, and society.", "Portugal, Lisbon, Portuguese government, Portuguese economy, Portuguese politics", "", "English, Portuguese", "Portugal", 75],
  ["Sweden", "sweden", "Current issues affecting Sweden, including politics, society, economy, crime, and energy.", "Sweden, Swedish government, Stockholm, Riksdag, Swedish economy, Swedish politics", "travel deals, tourism ads", "English, Swedish", "Sweden", 90],
];
const starterSources = [
  ["BBC World", "https://feeds.bbci.co.uk/news/world/rss.xml", "rss", "United Kingdom", "English"],
  ["The Local Sweden", "https://feeds.thelocal.com/rss/se", "local", "Sweden", "English"],
  ["The Hacker News", "https://feeds.feedburner.com/TheHackersNews", "rss", "Global", "English"],
  ["BleepingComputer", "https://www.bleepingcomputer.com/feed/", "rss", "Global", "English"],
  ["notrepost daily", "https://notrepost.com", "scrape", "Global", "English"],
];
// Sources that used to be seeded but are dead, non-English or unimplemented.
// English-only for now; these get switched off (not deleted) on existing databases.
const retiredSourceNames = ["Reuters World", "SVT Nyheter", "GDELT Discovery"];
let seedPromise: Promise<void> | null = null;
export async function seedNewsWorkspace() {
  if (seedPromise) return seedPromise;
  seedPromise = (async () => { const db = getDb(); if (!db) throw new Error("Database unavailable"); await ensureSchema();
    const lock = await db.execute({ sql: "SELECT id FROM digestRuns WHERE slotKey = ? LIMIT 1", args: ["__pipeline_lock__"] });
    if (!lock.rows.length) await db.execute({ sql: "INSERT INTO digestRuns(slotKey,type,status) VALUES(?,?,?)", args: ["__pipeline_lock__", "manual", "completed"] });
    const topics = await db.execute("SELECT id FROM topics LIMIT 1"); if (!topics.rows.length) for (const t of starterTopics) await db.execute({ sql: "INSERT INTO topics(name,slug,description,keywords,exclusions,languages,regions,priority,articleLimit,active) VALUES(?,?,?,?,?,?,?,?,?,1)", args: [...t, 8] });
    // Idempotent: adds any starter source that is missing by name, repoints The Local's old feed URL, retires dead/non-English ones.
    for (const s of starterSources) { const found = await db.execute({ sql: "SELECT id FROM sources WHERE name = ? LIMIT 1", args: [s[0]] }); if (!found.rows.length) await db.execute({ sql: "INSERT INTO sources(name,url,type,country,language,active,status,failureCount) VALUES(?,?,?,?,?,1,'untested',0)", args: s }); }
    for (const s of starterSources) await db.execute({ sql: "UPDATE sources SET url=? WHERE name=? AND url<>? AND name='The Local Sweden'", args: [s[1], s[0], s[1]] });
    for (const name of retiredSourceNames) await db.execute({ sql: "UPDATE sources SET active=0,status='offline' WHERE name=? AND active=1", args: [name] });
  })(); try { await seedPromise; } finally { seedPromise = null; }
}

export async function upsertUser(input: Partial<User> & { openId: string; passwordHash?: string | null }) { const db = getDb(); if (!db) throw new Error("Database unavailable"); await ensureSchema(); await db.execute({ sql: `INSERT INTO users(openId,username,passwordHash,name,email,loginMethod,role) VALUES(?,?,?,?,?,?,?) ON CONFLICT(openId) DO UPDATE SET username=excluded.username,passwordHash=excluded.passwordHash,name=excluded.name,email=excluded.email,loginMethod=excluded.loginMethod,role=excluded.role,lastSignedIn=unixepoch()*1000`, args: [input.openId, input.username ?? null, input.passwordHash ?? null, input.name ?? null, input.email ?? null, input.loginMethod ?? "password", input.role ?? "user"] }); }
export async function getUserByOpenId(openId: string) { const db = getDb(); if (!db) return undefined; await ensureSchema(); const r = await db.execute({ sql: "SELECT * FROM users WHERE openId=? LIMIT 1", args: [openId] }); return r.rows[0] ? user(r.rows[0] as Row) : undefined; }
export async function getUserByUsername(username: string) { const db = getDb(); if (!db) return undefined; await ensureSchema(); const r = await db.execute({ sql: "SELECT * FROM users WHERE username=? LIMIT 1", args: [username] }); return r.rows[0] ? user(r.rows[0] as Row) : undefined; }

export async function listTopics() { const db = getDb(); if (!db) return []; await seedNewsWorkspace(); const r = await db.execute("SELECT * FROM topics ORDER BY priority DESC,name ASC"); return r.rows.map(x => topic(x as Row)); }
export async function listSources() { const db = getDb(); if (!db) return []; await seedNewsWorkspace(); const r = await db.execute("SELECT * FROM sources ORDER BY active DESC,name ASC"); return r.rows.map(x => source(x as Row)); }
export async function listStories() { const db = getDb(); if (!db) return []; await seedNewsWorkspace(); const r = await db.execute("SELECT * FROM stories ORDER BY lastUpdatedAt DESC"); return r.rows.map(x => story(x as Row)); }
export async function listRuns() { const db = getDb(); if (!db) return []; await ensureSchema(); const r = await db.execute("SELECT * FROM digestRuns WHERE slotKey != '__pipeline_lock__' ORDER BY createdAt DESC LIMIT 20"); return r.rows.map(x => run(x as Row)); }
export async function getRun(id: number) { const db = getDb(); if (!db) return null; await ensureSchema(); const r = await db.execute({ sql: "SELECT * FROM digestRuns WHERE id=?", args: [id] }); return r.rows[0] ? run(r.rows[0] as Row) : null; }
export async function createTopic(input: Omit<Topic, "id"|"slug"|"createdAt"|"updatedAt"|"active">) { const db = getDb(); if (!db) throw new Error("Database unavailable"); await ensureSchema(); const slug = input.name.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || `topic-${Date.now()}`; const r = await db.execute({ sql: "INSERT INTO topics(name,slug,description,keywords,exclusions,languages,regions,priority,articleLimit,active) VALUES(?,?,?,?,?,?,?,?,?,1) RETURNING *", args: [input.name,slug,input.description,input.keywords,input.exclusions,input.languages,input.regions,input.priority,input.articleLimit] }); return r.rows[0] ? topic(r.rows[0] as Row) : null; }
export async function updateTopic(id: number, input: Partial<Topic>) { const db = getDb(); if (!db) throw new Error("Database unavailable"); await ensureSchema(); const allowed = ["name","description","keywords","exclusions","languages","regions","priority","articleLimit","active"] as const; const fields = allowed.filter(k => input[k] !== undefined); if (fields.length) await db.execute({ sql: `UPDATE topics SET ${fields.map(k=>`${k}=?`).join(",")},updatedAt=unixepoch()*1000 WHERE id=?`, args: [...fields.map(k => input[k] as string | number | boolean | null), id] }); const r = await db.execute({ sql:"SELECT * FROM topics WHERE id=?",args:[id] }); return r.rows[0] ? topic(r.rows[0] as Row) : null; }
export async function deleteTopic(id: number) { const db=getDb(); if(!db) throw new Error("Database unavailable"); await db.execute({sql:"DELETE FROM topics WHERE id=?",args:[id]}); return {success:true}; }
export async function createSource(input: {name:string;url:string;type:SourceType;country:string;language:string}) { const db=getDb(); if(!db) throw new Error("Database unavailable"); await ensureSchema(); const r=await db.execute({sql:"INSERT INTO sources(name,url,type,country,language,active,status,failureCount) VALUES(?,?,?,?,?,1,'untested',0) RETURNING *",args:[input.name,input.url,input.type,input.country,input.language]}); return r.rows[0]?source(r.rows[0] as Row):null; }
export async function updateSource(id:number,input:Partial<Source>) { const db=getDb(); if(!db) throw new Error("Database unavailable"); const allowed=["name","url","type","country","language","active","status"] as const; const fields=allowed.filter(k=>input[k]!==undefined); if(fields.length) await db.execute({sql:`UPDATE sources SET ${fields.map(k=>`${k}=?`).join(",")},updatedAt=unixepoch()*1000 WHERE id=?`,args:[...fields.map(k=>input[k] as string | number | boolean | null),id]}); const r=await db.execute({sql:"SELECT * FROM sources WHERE id=?",args:[id]}); return r.rows[0]?source(r.rows[0] as Row):null; }

export async function insertSourceArticle(input: {sourceId:number;title:string;canonicalUrl:string;urlHash:string;description?:string|null;originalLanguage:string;publisher:string;publishedAt?:Date|null;imageUrl?:string|null}) { const db=getDb(); if(!db) throw new Error("Database unavailable"); await ensureSchema(); try { const r=await db.execute({sql:"INSERT INTO sourceArticles(sourceId,title,canonicalUrl,urlHash,description,originalLanguage,publisher,publishedAt,imageUrl) VALUES(?,?,?,?,?,?,?,?,?) RETURNING *",args:[input.sourceId,input.title,input.canonicalUrl,input.urlHash,input.description??null,input.originalLanguage,input.publisher,input.publishedAt?.getTime()??null,input.imageUrl??null]}); return r.rows[0] as Row; } catch { return null; } }
export async function listSourceArticles(limit=200) { const db=getDb(); if(!db) return []; await ensureSchema(); const r=await db.execute({sql:"SELECT * FROM sourceArticles ORDER BY publishedAt DESC LIMIT ?",args:[limit]}); return r.rows as Row[]; }
export async function setSourceHealth(id:number, ok:boolean, failureCount=0) { const db=getDb(); if(!db) return; await db.execute({sql:"UPDATE sources SET status=?,lastRetrievedAt=unixepoch()*1000,failureCount=?,updatedAt=unixepoch()*1000 WHERE id=?",args:[ok?"healthy":"degraded",failureCount,id]}); }

export async function acquireRunLock(type:RunType) { const db=getDb(); if(!db) throw new Error("Database unavailable"); await seedNewsWorkspace(); /* creates the lock row and starter data on a fresh database */ const lock=await db.execute({sql:"UPDATE digestRuns SET status='running',startedAt=unixepoch()*1000 WHERE slotKey='__pipeline_lock__' AND (status NOT IN ('running','queued') OR startedAt < (unixepoch()-600)*1000)",args:[]}); if(lock.rowsAffected!==1) { const active=await db.execute("SELECT id FROM digestRuns WHERE status IN ('queued','running') LIMIT 1"); return {acquired:false as const,runId:num((active.rows[0] as Row|undefined)?.id)}; } const slot=`${new Date().toISOString().slice(0,10)}-${type}-${Date.now()}`; try { const r=await db.execute({sql:"INSERT INTO digestRuns(slotKey,type,status,startedAt) VALUES(?,?,?,unixepoch()*1000) RETURNING id",args:[slot,type,"running"]}); return {acquired:true as const,runId:num((r.rows[0] as Row).id),slotKey:slot}; } catch(e) { await db.execute("UPDATE digestRuns SET status='completed' WHERE slotKey='__pipeline_lock__'"); throw e; } }
export async function finishRun(runId:number, values:Partial<DigestRun>) { const db=getDb(); if(!db) return; const fields=["status","articleCount","storyCount","updatedStoryCount","errorCount","errorMessage"] as const; const set=fields.filter(k=>values[k]!==undefined); if(set.length) await db.execute({sql:`UPDATE digestRuns SET ${set.map(k=>`${k}=?`).join(",")},finishedAt=unixepoch()*1000 WHERE id=?`,args:[...set.map(k=>values[k] as string | number | null),runId]}); await db.execute("UPDATE digestRuns SET status='completed',finishedAt=unixepoch()*1000 WHERE slotKey='__pipeline_lock__'"); }

export async function getStoryBySlug(slug:string) { const db=getDb(); if(!db) return null; await seedNewsWorkspace(); const s=await db.execute({sql:"SELECT * FROM stories WHERE slug=?",args:[slug]}); if(!s.rows[0]) return null; const st=story(s.rows[0] as Row); const [v,u,refs,comp]=await Promise.all([db.execute({sql:"SELECT * FROM storyVersions WHERE storyId=? ORDER BY generatedAt DESC",args:[st.id]}),db.execute({sql:"SELECT * FROM storyUpdates WHERE storyId=? ORDER BY updateDate DESC",args:[st.id]}),db.execute({sql:"SELECT * FROM \"references\" WHERE storyId=? ORDER BY createdAt DESC",args:[st.id]}),db.execute({sql:"SELECT ss.relationship,sa.title,sa.publisher,sa.canonicalUrl as url,sa.publishedAt FROM storySources ss JOIN sourceArticles sa ON ss.sourceArticleId=sa.id WHERE ss.storyId=?",args:[st.id]})]); return {story:st,versions:v.rows.map(x=>{const r=x as Row;return{id:num(r.id),versionNumber:num(r.versionNumber),whatHappened:String(r.whatHappened??""),whatIsConfirmed:String(r.whatIsConfirmed??""),differentAccounts:String(r.differentAccounts??""),context:String(r.context??""),whatRemainsUncertain:String(r.whatRemainsUncertain??""),referencesText:String(r.referencesText??""),generatedAt:date(r.generatedAt)}}),updates:u.rows.map(x=>{const r=x as Row;return{id:num(r.id),updateDate:date(r.updateDate),content:String(r.content??""),sourceCount:num(r.sourceCount)}}),references:refs.rows.map(x=>{const r=x as Row;return{id:num(r.id),title:String(r.title??""),publisher:String(r.publisher??""),url:String(r.url??"")}}),sourceComparison:comp.rows.map(x=>{const r=x as Row;return{relationship:String(r.relationship??""),title:String(r.title??""),publisher:String(r.publisher??""),url:String(r.url??"")}})}; }


export async function findStoryBySlug(slug: string) { const db=getDb(); if(!db) return null; const r=await db.execute({sql:"SELECT * FROM stories WHERE slug=? LIMIT 1",args:[slug]}); return r.rows[0] ? story(r.rows[0] as Row) : null; }
export async function createStoryWithVersion(input:{topicId:number;slug:string;title:string;summary:string;sourceCount:number;whatHappened:string;whatIsConfirmed:string;differentAccounts:string;context:string;whatRemainsUncertain:string;referencesText:string;publishedAt:number}) { const db=getDb(); if(!db) throw new Error("Database unavailable"); await ensureSchema(); const r=await db.execute({sql:"INSERT INTO stories(topicId,slug,title,status,summary,sourceCount,importanceScore,createdAt,lastUpdatedAt) VALUES(?,?,?,'active',?,?,50,?,?) RETURNING id",args:[input.topicId,input.slug,input.title,input.summary,input.sourceCount,input.publishedAt,input.publishedAt]}); const id=num((r.rows[0] as Row).id); await db.execute({sql:"INSERT INTO storyVersions(storyId,versionNumber,whatHappened,whatIsConfirmed,differentAccounts,context,whatRemainsUncertain,referencesText) VALUES(?,?,?,?,?,?,?,?)",args:[id,1,input.whatHappened,input.whatIsConfirmed,input.differentAccounts,input.context,input.whatRemainsUncertain,input.referencesText]}); return id; }
export async function linkStorySource(input:{storyId:number;sourceArticleId:number;relationship:string;publisher:string;title:string;url:string;publishedAt:Date|null;versionId?:number}) { const db=getDb(); if(!db) throw new Error("Database unavailable"); await db.execute({sql:"INSERT OR IGNORE INTO storySources(storyId,sourceArticleId,relationship) VALUES(?,?,?)",args:[input.storyId,input.sourceArticleId,input.relationship]}); await db.execute({sql:"INSERT INTO \"references\"(storyId,versionId,sourceArticleId,publisher,title,url,publishedAt) VALUES(?,?,?,?,?,?,?)",args:[input.storyId,input.versionId??null,input.sourceArticleId,input.publisher,input.title,input.url,input.publishedAt?.getTime()??null]}); }
export async function listStorySourceArticles() { const db=getDb(); if(!db) return []; await ensureSchema(); const r=await db.execute("SELECT sa.* FROM sourceArticles sa ORDER BY sa.publishedAt DESC LIMIT 200"); return r.rows as Row[]; }
export async function getTopicIdBySlug(slug:string) { const db=getDb(); if(!db) return 1; const r=await db.execute({sql:"SELECT id FROM topics WHERE slug=? LIMIT 1",args:[slug]}); return r.rows[0] ? num((r.rows[0] as Row).id) : 1; }
export async function getSourceFailureCount(id:number) { const db=getDb(); if(!db) return 0; const r=await db.execute({sql:"SELECT failureCount FROM sources WHERE id=?",args:[id]}); return num((r.rows[0] as Row|undefined)?.failureCount); }
export async function markStoryUpdated(storyId:number,input:{content:string;summary:string;whatHappened:string;whatIsConfirmed:string;differentAccounts:string;context:string;whatRemainsUncertain:string;referencesText:string;sourceCount:number}) { const db=getDb(); if(!db) throw new Error("Database unavailable"); const v=await db.execute({sql:"SELECT COALESCE(MAX(versionNumber),0) as versionNumber FROM storyVersions WHERE storyId=?",args:[storyId]}); const n=num((v.rows[0] as Row).versionNumber)+1; await db.batch([{sql:"INSERT INTO storyUpdates(storyId,content,sourceCount) VALUES(?,?,?)",args:[storyId,input.content,input.sourceCount]},{sql:"INSERT INTO storyVersions(storyId,versionNumber,whatHappened,whatIsConfirmed,differentAccounts,context,whatRemainsUncertain,referencesText) VALUES(?,?,?,?,?,?,?,?)",args:[storyId,n,input.whatHappened,input.whatIsConfirmed,input.differentAccounts,input.context,input.whatRemainsUncertain,input.referencesText]},{sql:"UPDATE stories SET summary=?,sourceCount=?,lastUpdatedAt=unixepoch()*1000 WHERE id=?",args:[input.summary,input.sourceCount,storyId]}],"write"); return n; }
export async function getAdminUser() { const db=getDb(); if(!db) throw new Error("Database unavailable"); await ensureSchema(); const r=await db.execute({sql:"SELECT * FROM users WHERE role='admin' AND passwordHash IS NOT NULL ORDER BY id LIMIT 1",args:[]}); return r.rows[0] ? user(r.rows[0] as Row) : null; }
export async function seedAdminUser(username:string,passwordHash:string) { const db=getDb(); if(!db) throw new Error("Database unavailable"); await ensureSchema(); await db.execute({sql:"INSERT INTO users(openId,username,passwordHash,name,loginMethod,role) VALUES(?,?,?,?,?,'admin') ON CONFLICT(username) DO UPDATE SET passwordHash=excluded.passwordHash,role='admin',loginMethod='password'",args:[`password:${username}`,username,passwordHash,username,"password"]}); }

// VeriFeed: articles not yet in any story, newest first. English sources only.
export async function listUnprocessedArticles(limit: number) { const db=getDb(); if(!db) return []; await ensureSchema(); const r=await db.execute({sql:"SELECT sa.* FROM sourceArticles sa JOIN sources s ON s.id=sa.sourceId WHERE s.active=1 AND s.language='English' AND NOT EXISTS (SELECT 1 FROM storySources ss WHERE ss.sourceArticleId=sa.id) ORDER BY COALESCE(sa.publishedAt,sa.retrievedAt) DESC LIMIT ?",args:[limit]}); return r.rows as Row[]; }
// The original article of recent stories, so later coverage can be added to their footer.
export async function listStoryOriginals(limit=400) { const db=getDb(); if(!db) return []; await ensureSchema(); const r=await db.execute({sql:"SELECT ss.storyId, sa.* FROM storySources ss JOIN sourceArticles sa ON sa.id=ss.sourceArticleId WHERE ss.relationship='primary' ORDER BY COALESCE(sa.publishedAt,sa.retrievedAt) DESC LIMIT ?",args:[limit]}); return r.rows as Row[]; }
export async function addStorySourceCount(storyId: number) { const db=getDb(); if(!db) throw new Error("Database unavailable"); await db.execute({sql:"UPDATE stories SET sourceCount=sourceCount+1 WHERE id=?",args:[storyId]}); }
export async function listTopicMatchers() { const db=getDb(); if(!db) return []; await seedNewsWorkspace(); const r=await db.execute("SELECT id,name,slug,keywords,priority FROM topics WHERE active=1 ORDER BY priority DESC"); return r.rows.map(x=>({id:num((x as Row).id),name:String((x as Row).name),slug:String((x as Row).slug),keywords:String((x as Row).keywords),priority:num((x as Row).priority)})); }

// ---- Read models for the VeriFeed UI ----
export type StoryCard = { story: Story; topicName: string; body: string; original: { publisher: string; title: string; url: string; publishedAt: Date | null; sourceId: number | null } | null; corroborations: Array<{ id: number; title: string; publisher: string; url: string; publishedAt: Date | null }> };
export async function listStoryCards(limit = 1000): Promise<StoryCard[]> {
  const db = getDb(); if (!db) return []; await seedNewsWorkspace();
  const [stories, links, bodies] = await Promise.all([
    db.execute({ sql: "SELECT s.*, t.name AS topicName FROM stories s LEFT JOIN topics t ON t.id=s.topicId ORDER BY s.lastUpdatedAt DESC LIMIT ?", args: [limit] }),
    db.execute("SELECT ss.storyId, ss.relationship, sa.id AS articleId, sa.sourceId, sa.title, sa.publisher, sa.canonicalUrl AS url, sa.publishedAt FROM storySources ss JOIN sourceArticles sa ON sa.id=ss.sourceArticleId ORDER BY ss.id ASC"),
    db.execute("SELECT v.storyId, v.whatHappened FROM storyVersions v JOIN (SELECT storyId, MAX(versionNumber) AS n FROM storyVersions GROUP BY storyId) m ON m.storyId=v.storyId AND m.n=v.versionNumber"),
  ]);
  const bodyByStory = new Map<number, string>(); for (const r of bodies.rows as Row[]) bodyByStory.set(num(r.storyId), String(r.whatHappened ?? ""));
  const linksByStory = new Map<number, Row[]>(); for (const r of links.rows as Row[]) { const k = num(r.storyId); linksByStory.set(k, [...(linksByStory.get(k) ?? []), r]); }
  return (stories.rows as Row[]).map(r => {
    const st = story(r); const rows = linksByStory.get(st.id) ?? []; const primary = rows.find(x => String(x.relationship) === "primary");
    return {
      story: st, topicName: r.topicName == null ? "General" : String(r.topicName), body: bodyByStory.get(st.id) ?? st.summary,
      original: primary ? { publisher: String(primary.publisher), title: String(primary.title), url: String(primary.url), publishedAt: date(primary.publishedAt), sourceId: num(primary.sourceId) } : null,
      corroborations: rows.filter(x => String(x.relationship) !== "primary").map(x => ({ id: num(x.articleId), title: String(x.title), publisher: String(x.publisher), url: String(x.url), publishedAt: date(x.publishedAt) })),
    };
  });
}
export type TopicWithStats = Topic & { storiesMatchedCount: number; lastMatchedAt: Date | null };
export async function listTopicsWithStats(): Promise<TopicWithStats[]> {
  const db = getDb(); if (!db) return []; const topics = await listTopics();
  const r = await db.execute("SELECT topicId, COUNT(*) AS n, MAX(createdAt) AS lastAt FROM stories GROUP BY topicId");
  const stats = new Map<number, Row>(); for (const x of r.rows as Row[]) stats.set(num(x.topicId), x);
  return topics.map(t => ({ ...t, storiesMatchedCount: num(stats.get(t.id)?.n), lastMatchedAt: date(stats.get(t.id)?.lastAt ?? null) }));
}
export async function deleteSource(id: number) { const db = getDb(); if (!db) throw new Error("Database unavailable"); await ensureSchema(); await db.execute({ sql: "DELETE FROM sources WHERE id=?", args: [id] }); return { success: true }; }
export async function updateAdminCredentials(id: number, username: string, passwordHash: string) { const db=getDb(); if(!db) throw new Error("Database unavailable"); await db.execute({sql:"UPDATE users SET username=?,name=?,openId=?,passwordHash=?,updatedAt=unixepoch()*1000 WHERE id=?",args:[username,username,`password:${username}`,passwordHash,id]}); }

// ---- password attempt counting (see _core/rateLimit.ts) ----
export async function recordAttempt(bucket: string, windowMs: number) {
  const db=getDb(); if(!db) throw new Error("Database unavailable"); await ensureSchema();
  const now = Date.now();
  await db.execute({sql:"DELETE FROM loginAttempts WHERE createdAt < ?",args:[now-windowMs]});
  const inserted = await db.execute({sql:"INSERT INTO loginAttempts(bucket,createdAt) VALUES(?,?) RETURNING id",args:[bucket,now]});
  const id = num((inserted.rows[0] as Row).id);
  const r = await db.execute({sql:"SELECT COUNT(*) AS n, MIN(createdAt) AS oldest FROM loginAttempts WHERE bucket=? AND id<=?",args:[bucket,id]});
  return { id, count: num((r.rows[0] as Row).n), oldest: num((r.rows[0] as Row).oldest) };
}
export async function removeAttempt(id: number) { const db=getDb(); if(!db) return; await db.execute({sql:"DELETE FROM loginAttempts WHERE id=?",args:[id]}); }
export async function clearAttempts(bucket: string) { const db=getDb(); if(!db) return; await db.execute({sql:"DELETE FROM loginAttempts WHERE bucket=?",args:[bucket]}); }

// ---- full article text, fetched when a story is first opened (see articleText.ts) ----
export async function getOriginalArticleUrl(slug: string) { const db=getDb(); if(!db) return null; await ensureSchema(); const r=await db.execute({sql:"SELECT sa.canonicalUrl AS url FROM stories s JOIN storySources ss ON ss.storyId=s.id AND ss.relationship='primary' JOIN sourceArticles sa ON sa.id=ss.sourceArticleId WHERE s.slug=? LIMIT 1",args:[slug]}); const row=r.rows[0] as Row|undefined; return row ? String(row.url) : null; }
export async function getSavedArticleText(url: string) { const db=getDb(); if(!db) return null; const r=await db.execute({sql:"SELECT text FROM articleTexts WHERE url=?",args:[url]}); const row=r.rows[0] as Row|undefined; return row ? String(row.text) : null; }
export async function saveArticleText(url: string, text: string) { const db=getDb(); if(!db) return; await db.execute({sql:"INSERT OR REPLACE INTO articleTexts(url,text) VALUES(?,?)",args:[url,text]}); }
