/**
 * GET /api/waitlist/founding tests.
 *
 * The route is a public display surface (FoundingSection.tsx on the landing
 * page), never a grant/deny decision, so it always responds 200 and degrades
 * rather than refusing outright: on any failure it omits the fields it could
 * not genuinely read (never a guessed number) instead of erroring. Exercises
 * the real getFoundingCap() (src/lib/founding-cap.ts, unmocked) against a
 * mocked Supabase client so the three response shapes are proven against the
 * actual fail-closed cap contract, not a stubbed helper.
 */

// --- Supabase mock ---
const mockEq = jest.fn();
const mockSelect = jest.fn(() => ({ eq: mockEq }));
const mockRpc = jest.fn();
const mockFrom = jest.fn(() => ({ select: mockSelect }));

jest.mock("@supabase/supabase-js", () => ({
  createClient: jest.fn(() => ({ from: mockFrom, rpc: mockRpc })),
}));

import { createClient } from "@supabase/supabase-js";
const mockCreateClient = createClient as jest.Mock;

// --- Next.js mock ---
jest.mock("next/server", () => ({
  NextResponse: {
    json: jest.fn((body: unknown, init?: ResponseInit) => ({
      body,
      status: init?.status ?? 200,
    })),
  },
}));

import { NextResponse } from "next/server";
const mockJson = NextResponse.json as jest.Mock;

// --- Route under test ---
import { GET } from "../../app/api/waitlist/founding/route";

function get(query = "") {
  return GET({ url: `https://crumbify.co.uk/api/waitlist/founding${query}` } as unknown as Request);
}

describe("GET /api/waitlist/founding", () => {
  let errorSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockSelect.mockReturnValue({ eq: mockEq });
    mockFrom.mockReturnValue({ select: mockSelect });
    mockCreateClient.mockReturnValue({ from: mockFrom, rpc: mockRpc });
    process.env.SUPABASE_URL = "https://test.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key";
  });

  afterEach(() => {
    errorSpy.mockRestore();
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  it("returns the live count/remaining/closed math when both count and cap are readable", async () => {
    mockEq.mockResolvedValue({ count: 40 });
    mockRpc.mockResolvedValue({ data: 100, error: null });

    await get();

    expect(mockJson).toHaveBeenCalledWith({
      count: 40,
      remaining: 60,
      closed: false,
      capAvailable: true,
    }, expect.anything());
  });

  it("marks closed true and remaining 0 once the live count has reached the live cap", async () => {
    mockEq.mockResolvedValue({ count: 100 });
    mockRpc.mockResolvedValue({ data: 100, error: null });

    await get();

    expect(mockJson).toHaveBeenCalledWith({
      count: 100,
      remaining: 0,
      closed: true,
      capAvailable: true,
    }, expect.anything());
  });

  it("returns 200 with capAvailable:false and neither `remaining` nor `closed` (but the real count) when the cap RPC fails", async () => {
    mockEq.mockResolvedValue({ count: 42 });
    mockRpc.mockResolvedValue({ data: null, error: { message: "permission denied" } });

    await get();

    expect(mockJson).toHaveBeenCalledWith({ count: 42, capAvailable: false });
    const [body, init] = mockJson.mock.calls[0];
    expect(body).not.toHaveProperty("remaining");
    expect(body).not.toHaveProperty("closed");
    expect(init?.status ?? 200).toBe(200);
    expect(errorSpy).toHaveBeenCalled();
  });

  it("returns 200 with capAvailable:false and no `count`, `remaining`, or `closed` when the waitlist count read returns an error", async () => {
    mockEq.mockResolvedValue({ count: null, error: { message: "permission denied" } });

    await get();

    expect(mockJson).toHaveBeenCalledWith({ capAvailable: false });
    const [body, init] = mockJson.mock.calls[0];
    expect(body).not.toHaveProperty("count");
    expect(body).not.toHaveProperty("remaining");
    expect(body).not.toHaveProperty("closed");
    expect(init?.status ?? 200).toBe(200);
  });

  it("omits count when the read has no error but also no count", async () => {
    mockEq.mockResolvedValue({ count: null, error: null, status: 200 });

    await get();

    expect(mockJson).toHaveBeenCalledWith({ capAvailable: false });
    expect(errorSpy).toHaveBeenCalledWith(
      "Founding availability unavailable: waitlist count read failed:",
      { status: 200, code: "COUNT_UNAVAILABLE" },
    );
  });

  it("returns 200 with capAvailable:false and no `count`, `remaining`, or `closed` when Supabase env vars are missing", async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    await get();

    expect(mockJson).toHaveBeenCalledWith({ capAvailable: false });
    expect(mockFrom).not.toHaveBeenCalled();
    const [body, init] = mockJson.mock.calls[0];
    expect(body).not.toHaveProperty("closed");
    expect(init?.status ?? 200).toBe(200);
  });

  it("returns 200 and logs a redacted failure when the waitlist count read rejects", async () => {
    mockEq.mockRejectedValue(new Error("network response included an email"));

    await get();

    expect(mockJson).toHaveBeenCalledWith({ capAvailable: false });
    expect(errorSpy).toHaveBeenCalledWith(
      "Founding availability unavailable: waitlist count read failed:",
      { status: 0, code: "FETCH_ERROR" },
    );
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain("network response");
  });

  it("never fabricates `closed` (present and === true only on the success path, absent on every degraded path)", async () => {
    // Degraded: cap RPC fails but count is readable - closed must be absent,
    // not a guessed false, since `closed` gates the CTA.
    mockEq.mockResolvedValue({ count: 999 });
    mockRpc.mockResolvedValue({ data: null, error: { message: "permission denied" } });

    await get();

    const [degradedBody] = mockJson.mock.calls[0];
    expect(degradedBody).not.toHaveProperty("closed");

    jest.clearAllMocks();
    errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    mockEq.mockResolvedValue({ count: 999 });
    mockRpc.mockResolvedValue({ data: 100, error: null });

    await get();

    const [successBody] = mockJson.mock.calls[0];
    expect(successBody).toHaveProperty("closed", true);
  });

  it("never returns a 503 or any non-200 status, on any failure path", async () => {
    delete process.env.SUPABASE_URL;
    await get();
    expect(mockJson.mock.calls[0][1]?.status ?? 200).toBe(200);

    jest.clearAllMocks();
    errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    process.env.SUPABASE_URL = "https://test.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key";
    mockEq.mockResolvedValue({ count: 5 });
    mockRpc.mockRejectedValue(new Error("network down"));
    await get();
    expect(mockJson.mock.calls[0][1]?.status ?? 200).toBe(200);
  });

  it("lets the CDN answer repeat requests for a short time when the counter was read in full", async () => {
    mockEq.mockResolvedValue({ count: 40 });
    mockRpc.mockResolvedValue({ data: 100, error: null });

    await get();

    expect(mockJson.mock.calls[0][1]).toEqual({
      headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=30" },
    });
  });

  it.each([
    ["the count cannot be read", { count: null, error: { code: "X" } }, { data: 100, error: null }],
    ["the cap cannot be read", { count: 5 }, { data: null, error: { message: "down" } }],
  ])("never caches a degraded answer: %s", async (_name, countResult, capResult) => {
    mockEq.mockResolvedValue(countResult);
    mockRpc.mockResolvedValue(capResult);

    await get();

    expect(mockJson.mock.calls[0][1]).toBeUndefined();
  });

  it.each(["?t=1", "?"])("answers 400 to %s without touching the database", async (query) => {
    await get(query);

    expect(mockCreateClient).not.toHaveBeenCalled();
    expect(mockJson.mock.calls[0][1]).toEqual({ status: 400 });
  });

  it("logs the reason on every failure path", async () => {
    delete process.env.SUPABASE_URL;
    await get();
    expect(errorSpy).toHaveBeenCalled();
  });
});
