import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getFoundingCap } from "@/lib/founding-cap";

// This endpoint is public and reads the database twice per call, so a complete answer is held at
// the CDN briefly. The counter can lag by up to a minute; degraded answers are never held.
const CACHE_HEADERS = { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=30" };

/**
 * Public founding-availability endpoint, read by FoundingSection.tsx on the
 * landing page. A request with a query string gets 400; every other one gets 200 - this is a display surface, not a
 * grant/deny decision, so it degrades rather than refuses (unlike the
 * webhook's deactivation check, which fails closed). It never invents a
 * value: `count` is present only when the live row count was actually read;
 * `remaining` and `closed` are present only when the live cap was actually
 * read too. A cap-read blip must never be reported as `closed: true` (a
 * fabricated "closed" would wrongly hide the CTA), so `closed` is omitted
 * rather than defaulted whenever the cap is unavailable - the CTA still
 * routes to Stripe, whose own payment-link deactivation and the SQL grant
 * check are the real gates, not this endpoint.
 */
export async function GET(request: Request) {
  // The site calls this without a query string; refuse any other form before reading anything.
  if (request.url.includes("?")) {
    return NextResponse.json({ error: "Query strings are not accepted" }, { status: 400 });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    console.error("Founding availability unavailable: Supabase environment variables are not configured");
    return NextResponse.json({ capAvailable: false });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let supabase: ReturnType<typeof createClient<any>>;
  let safeCount: number;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    supabase = createClient<any>(url, key);
    const { count, error, status } = await supabase
      .from("waitlist")
      .select("*", { count: "exact", head: true })
      .eq("tier", "founding_member");
    if (error || typeof count !== "number" || !Number.isFinite(count)) {
      console.error("Founding availability unavailable: waitlist count read failed:", {
        status: status ?? 0,
        code: error?.code ?? "COUNT_UNAVAILABLE",
      });
      return NextResponse.json({ capAvailable: false });
    }
    safeCount = count;
  } catch {
    console.error(
      "Founding availability unavailable: waitlist count read failed:",
      { status: 0, code: "FETCH_ERROR" },
    );
    return NextResponse.json({ capAvailable: false });
  }

  try {
    const cap = await getFoundingCap(supabase);
    const remaining = Math.max(0, cap - safeCount);
    const closed = safeCount >= cap;

    return NextResponse.json(
      { count: safeCount, remaining, closed, capAvailable: true },
      { headers: CACHE_HEADERS }
    );
  } catch {
    console.error(
      "Founding availability degraded: cap unavailable:",
      { status: 0, code: "CAP_UNAVAILABLE" },
    );
    return NextResponse.json({ count: safeCount, capAvailable: false });
  }
}
