/**
 * Turso is the single runtime database. The application uses the SQL bootstrap in
 * server/db.ts, so this file intentionally contains no ORM tables or MySQL types.
 * It remains as a compatibility export for older imports and tooling.
 */
export type { User, Topic, Source, SourceArticle, Story, DigestRun, Role, SourceType, SourceStatus, StoryStatus, RunType, RunStatus, DeliveryStatus } from "../server/db";
