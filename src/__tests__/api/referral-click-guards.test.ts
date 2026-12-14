/**
 * Write rules of the two public referral routes (/referral?code= and /ref?u=), run against a small
 * in-memory stand-in for the three tables they touch, so each test asserts on the rows that end up
 * stored rather than on which calls were made.
 */

import { createHash } from "node:crypto";

type Row = Record<string, unknown>;

const db: { referral_codes: Row[]; profiles: Row[]; referral_clicks: Row[] } = {
  referral_codes: [],
  profiles: [],
  referral_clicks: [],
};

const failures: { lookup?: "error" | "throw" } = {};

function fakeFrom(table: keyof typeof db) {
  return {
    select() {
      const filters: Array<(row: Row) => boolean> = [];
      const query = {
        eq(column: string, value: unknown) {
          filters.push((row) => row[column] === value);
          return query;
        },
        maybeSingle() {
          if (failures.lookup === "throw") return Promise.reject(new Error("lookup unreachable for a@b.io"));
          if (failures.lookup === "error") {
            return Promise.resolve({ data: null, error: { message: "lookup denied for a@b.io" } });
          }
          const data = db[table].find((row) => filters.every((matches) => matches(row))) ?? null;
          return Promise.resolve({ data, error: null });
        },
      };
      return query;
    },
    insert(row: Row) {
      db[table].push({ created_at: new Date().toISOString(), ...row });
      return Promise.resolve({ error: null });
    },
  };
}

const mockFrom = jest.fn(fakeFrom);
const mockAfterTasks: Array<() => unknown> = [];

jest.mock("@supabase/supabase-js", () => ({
  createClient: jest.fn(() => ({ from: mockFrom })),
}));

jest.mock("next/server", () => ({
  after: jest.fn((task: () => unknown) => {
    mockAfterTasks.push(task);
  }),
  NextResponse: {
    redirect: jest.fn((url: URL, status: number) => ({
      status,
      headers: new Headers({ location: url.toString() }),
    })),
  },
}));

import { GET as getReferral } from "../../app/referral/route";
import { GET as getInvite } from "../../app/ref/route";

const IOS_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15";
const hashOf = (ip: string) => createHash("sha256").update(`test-salt:${ip}`).digest("hex");

async function runAfterTasks() {
  while (mockAfterTasks.length > 0) await mockAfterTasks.shift()?.();
}

function buildRequest(path: string, headers: Record<string, string>): Request {
  return {
    url: `https://crumbify.co.uk${path}`,
    headers: new Headers({ "user-agent": IOS_UA, ...headers }),
  } as unknown as Request;
}

/** One visit, including the work the route defers until after the response. */
async function visit(path: string, headers: Record<string, string> = { "x-real-ip": "1.2.3.4" }) {
  const handler = path.startsWith("/referral") ? getReferral : getInvite;
  const response = await handler(buildRequest(path, headers));
  await runAfterTasks();
  return { status: response.status, location: response.headers.get("location") };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockFrom.mockImplementation(fakeFrom);
  mockAfterTasks.length = 0;
  delete failures.lookup;
  db.referral_codes = [{ code: "JESS10" }];
  db.profiles = [{ username: "sam_eats" }];
  db.referral_clicks = [];
  process.env.SUPABASE_URL = "https://test.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
  process.env.REFERRAL_IP_SALT = "test-salt";
  process.env.NEXT_PUBLIC_APP_STORE_URL = "https://apps.apple.com/app/crumbify";
});

afterEach(() => {
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.REFERRAL_IP_SALT;
  delete process.env.NEXT_PUBLIC_APP_STORE_URL;
});

describe("only links that exist are recorded", () => {
  it("records a registered code under its stored spelling, however the link was typed", async () => {
    await visit("/referral?code=jess10");
    expect(db.referral_clicks.map((r) => r.code)).toEqual(["JESS10"]);
  });

  it("records a real username", async () => {
    await visit("/ref?u=Sam_Eats");
    expect(db.referral_clicks.map((r) => r.code)).toEqual(["sam_eats"]);
  });

  it.each([
    "/referral?code=NOBODY",
    "/referral?code=sam_eats",
    "/ref?u=nobody_here",
    "/ref?u=jess10",
  ])("writes nothing for %s", async (path) => {
    await visit(path);
    expect(db.referral_clicks).toEqual([]);
  });

  it.each([
    ["/referral?code=JESS10", "/referral?code=NOBODY"],
    ["/ref?u=sam_eats", "/ref?u=nobody_here"],
  ])("answers %s and %s identically", async (real, unknown) => {
    expect(await visit(unknown)).toEqual(await visit(real));
  });

  it.each(["/referral?code=JESS10", "/referral?code=NOBODY", "/ref?u=sam_eats", "/ref?u=nobody_here"])(
    "does no database work before the response for %s, so timing tells nothing",
    async (path) => {
      const handler = path.startsWith("/referral") ? getReferral : getInvite;
      const response = await handler(buildRequest(path, { "x-real-ip": "1.2.3.4" }));

      expect(response.status).toBe(302);
      expect(mockFrom).not.toHaveBeenCalled();
      await runAfterTasks();
    }
  );

  it.each(["error", "throw"] as const)(
    "writes nothing, and still redirects, when the lookup fails (%s)",
    async (mode) => {
      const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
      try {
        failures.lookup = mode;
        const result = await visit("/referral?code=JESS10");

        expect(result).toEqual({ status: 302, location: "https://apps.apple.com/app/crumbify" });
        expect(db.referral_clicks).toEqual([]);
        expect(errorSpy).toHaveBeenCalledTimes(1);
        expect(errorSpy.mock.calls.flat().join(" ")).not.toContain("a@b.io");
      } finally {
        errorSpy.mockRestore();
      }
    }
  );
});

describe("client address used for ip_hash", () => {
  it.each(["x-vercel-forwarded-for", "x-real-ip"])(
    "takes %s, which the platform sets, over a different x-forwarded-for",
    async (header) => {
      await visit("/ref?u=sam_eats", { [header]: "203.0.113.7", "x-forwarded-for": "198.51.100.9" });
      expect(db.referral_clicks.map((r) => r.ip_hash)).toEqual([hashOf("203.0.113.7")]);
    }
  );

  it("falls back to the first x-forwarded-for entry", async () => {
    await visit("/ref?u=sam_eats", { "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
    expect(db.referral_clicks.map((r) => r.ip_hash)).toEqual([hashOf("203.0.113.7")]);
  });
});
