import { purgeOldSessions } from "@/lib/live";
import { route } from "@/lib/http";

/** Runs twice a day (vercel.json). It only removes data that is already past its limit, so it needs no secret. */
export const GET = route(async () => {
  await purgeOldSessions();
  return { ok: true };
});
