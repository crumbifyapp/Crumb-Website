import { createHash } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { redactForLog } from "@/lib/redact-log";
import { normaliseReferralCode } from "@/lib/referral-code";

/**
 * Shared referral click logging, used by BOTH public referral routes:
 *   - src/app/referral/route.ts  (`/referral?code=X`, influencer tracking links)
 *   - src/app/ref/route.ts       (`/ref?u=<username>`, the in-app invite link, #1191)
 * Keep this the single place that writes `referral_clicks` so the two never drift: the app
 * backend (supabase/functions/likely-inviter in the app repo) matches a new user's IP against the
 * `ip_hash` column written here, so the hash MUST stay sha256("<salt>:<ip>") with the same salt
 * (env REFERRAL_IP_SALT, falling back to the service-role key when unset).
 *
 * Both routes are public and unauthenticated, so writing is restricted:
 *   - only a target that exists is recorded: a code in referral_codes, or a username in profiles;
 *   - one address creates at most MAX_NEW_CLICK_ROWS_PER_IP_PER_HOUR rows an hour;
 *   - recording fails closed: if a check cannot be read, nothing is written. A missed row costs one
 *     "did this friend invite you?" suggestion or one dashboard count, never the redirect.
 * Routes call this through next/server `after()`, so the response neither waits on these checks nor
 * differs in timing between a target that exists and one that does not.
 */

export type Platform = "ios" | "android" | "other";

export type ReferralTarget =
  | { kind: "code"; value: string }
  | { kind: "username"; value: string };

/**
 * One person opens one or two invite or creator links in an hour; the headroom is for shared
 * addresses (campus Wi-Fi, mobile carrier NAT). One link reuses one row per address, so only
 * different links use up the allowance.
 */
export const MAX_NEW_CLICK_ROWS_PER_IP_PER_HOUR = 10;
const NEW_ROW_WINDOW_MS = 60 * 60 * 1000;

const DATABASE_TIMEOUT_MS = 3000;

/** fetch that gives up after DATABASE_TIMEOUT_MS, still honouring a signal the caller passed. */
const fetchWithTimeout: typeof fetch = (input, init) => {
  const timeout = AbortSignal.timeout(DATABASE_TIMEOUT_MS);
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  return fetch(input, { ...init, signal });
};

/** Postgres unique_violation: this visitor already clicked this code. */
const UNIQUE_VIOLATION = "23505";

export function detectPlatform(userAgent: string | null): Platform {
  if (!userAgent) return "other";
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "other";
}

// Never store or log the raw client IP: only a salted hash. This repo is
// public and the DB tracks UGC referral traffic, so the IP itself must not
// be persisted anywhere. The table has ONE row per (code, ip_hash) visitor,
// enforced by a PARTIAL unique index (WHERE ip_hash IS NOT NULL), which a
// plain ON CONFLICT write cannot target (Postgres 42P10), so the write is a
// plain insert and a repeat click refreshes the existing row's created_at.

// The site runs on Vercel, which sets all three of these itself and discards what a client sends.
// x-forwarded-for is read last because a proxy placed in front of Vercel could rewrite it.
const CLIENT_IP_HEADERS = ["x-vercel-forwarded-for", "x-real-ip", "x-forwarded-for"] as const;

function resolveClientIp(headers: Headers): string | null {
  for (const name of CLIENT_IP_HEADERS) {
    const first = headers.get(name)?.split(",")[0]?.trim();
    if (first) return first;
  }
  return null;
}

function hashIp(ip: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ClickClient = SupabaseClient<any>;

/** The stored spelling of the code or username, or null when it does not exist or cannot be read. */
async function findClickKey(supabase: ClickClient, target: ReferralTarget): Promise<string | null> {
  const { table, column, value } =
    target.kind === "code"
      ? { table: "referral_codes", column: "code", value: normaliseReferralCode(target.value) }
      : { table: "profiles", column: "username", value: target.value };
  const { data, error } = await supabase.from(table).select(column).eq(column, value).maybeSingle();
  if (error) {
    console.error("referral target lookup failed:", redactForLog(error));
    return null;
  }
  return data ? value : null;
}

/** Whether this address is still under its allowance; false when that cannot be read. */
async function mayCreateRow(supabase: ClickClient, ipHash: string): Promise<boolean> {
  const since = new Date(Date.now() - NEW_ROW_WINDOW_MS).toISOString();
  const { count, error } = await supabase
    .from("referral_clicks")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gt("created_at", since);
  if (error || typeof count !== "number") {
    console.error("referral_clicks count failed:", redactForLog(error));
    return false;
  }
  return count < MAX_NEW_CLICK_ROWS_PER_IP_PER_HOUR;
}

/**
 * Repeat click from the same visitor: move the existing row's time forward so the app's 24 h
 * inviter window counts from the latest click. Changes nothing when there is no such row.
 */
async function refreshClick(
  supabase: ClickClient,
  code: string,
  ipHash: string,
  platform: Platform
): Promise<void> {
  const { error } = await supabase
    .from("referral_clicks")
    .update({ created_at: new Date().toISOString(), platform })
    .eq("code", code)
    .eq("ip_hash", ipHash);
  if (error) console.error("referral_clicks refresh failed:", redactForLog(error));
}

/**
 * Records one referral click for `target` (already shape-checked by the caller). A request made for
 * something other than a page (Sec-Fetch-Dest present and not "document") is not a visit.
 * Never throws: a missing config, an unknown address or target, or a Supabase failure is logged
 * (redacted) or skipped silently.
 */
export async function recordReferralClick(
  request: Request,
  target: ReferralTarget,
  platform: Platform
): Promise<void> {
  const destination = request.headers.get("sec-fetch-dest");
  if (destination !== null && destination !== "document") return;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const salt = process.env.REFERRAL_IP_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const clientIp = resolveClientIp(request.headers);

  if (!(url && key && salt && clientIp)) return;

  try {
    const ipHash = hashIp(clientIp, salt);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const supabase = createClient<any>(url, key, { global: { fetch: fetchWithTimeout } });
    const code = await findClickKey(supabase, target);
    if (code === null) return;
    if (await mayCreateRow(supabase, ipHash)) {
      const { error } = await supabase.from("referral_clicks").insert({
        code,
        platform,
        ip_hash: ipHash,
      });
      if (!error) return;
      if (error.code !== UNIQUE_VIOLATION) {
        console.error("referral_clicks insert failed:", redactForLog(error));
        return;
      }
    }
    // Over the allowance an existing row is still refreshed, since that adds no row.
    await refreshClick(supabase, code, ipHash, platform);
  } catch (err) {
    console.error("referral_clicks insert threw:", redactForLog(err));
  }
}
