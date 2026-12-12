import { createHash } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { clearAttempts, recordAttempt, removeAttempt } from "../db.js";

// Password guesses are limited in the database, because serverless instances share no memory.
export const ATTEMPTS_PER_ADDRESS = 5; // per hour, per client address
export const ATTEMPTS_OVERALL = 50; // per hour, all addresses together (slows guessing from many machines)
const WINDOW_MS = 60 * 60 * 1000;

const keyFor = (address: string) => createHash("sha256").update(address).digest("hex").slice(0, 32);

// Call BEFORE checking a password: the attempt is counted first, so parallel requests cannot slip past.
// Returns a function to call when the password was right, which forgets this address's attempts.
export async function reservePasswordAttempt(address: string) {
  const key = keyFor(address);
  const reserved: number[] = [];
  for (const [bucket, limit] of [[key, ATTEMPTS_PER_ADDRESS], ["all", ATTEMPTS_OVERALL]] as const) {
    const attempt = await recordAttempt(bucket, WINDOW_MS);
    reserved.push(attempt.id);
    if (attempt.count > limit) {
      // A refused request must not push the unlock time further away.
      for (const id of reserved) await removeAttempt(id);
      const minutes = Math.max(1, Math.ceil((attempt.oldest + WINDOW_MS - Date.now()) / 60000));
      throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` });
    }
  }
  return async () => {
    await clearAttempts(key);
    await removeAttempt(reserved[1]);
  };
}
