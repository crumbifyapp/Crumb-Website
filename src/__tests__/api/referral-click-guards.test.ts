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

const failures: { lookup?: "error" | "throw"; count?: "error" | "missing" } = {};

function fakeFrom(table: keyof typeof db) {
  return {
    select(_columns: string, options?: { head?: boolean }) {
      const filters: Array<(row: Row) => boolean> = [];
      const query = {
        eq(column: string, value: unknown) {
          filters.push((row) => row[column] === value);
          return query;
        },
        gt(column: string, value: string) {
          filters.push((row) => Date.parse(String(row[column])) > Date.parse(value));
          if (!options?.head) throw new Error("only the head count is stubbed");
          if (failures.count === "error") {
            return Promise.resolve({ count: null, error: { message: "count denied for a@b.io" } });
          }
          if (failures.count === "missing") return Promise.resolve({ count: null, error: null });
          const count = db[table].filter((row) => filters.every((matches) => matches(row))).length;
          return Promise.resolve({ count, error: null });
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
      // The live table is unique on (code, ip_hash).
      if (db[table].some((other) => other.code === row.code && other.ip_hash === row.ip_hash)) {
        return Promise.resolve({ error: { code: "23505", message: "duplicate key" } });
      }
      db[table].push({ created_at: new Date().toISOString(), ...row });
      return Promise.resolve({ error: null });
    },
    update(patch: Row) {
      return {
        eq: (first: string, firstValue: unknown) => ({
          eq: (second: string, secondValue: unknown) => {
            for (const row of db[table]) {
              if (row[first] === firstValue && row[second] === secondValue) Object.assign(row, patch);
            }
            return Promise.resolve({ error: null });
          },
        }),
      };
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
import { MAX_NEW_CLICK_ROWS_PER_IP_PER_HOUR as CAP } from "../../lib/referral-click";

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
  delete failures.count;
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

describe("only page visits are counted", () => {
  const from = (dest: string) => ({ "x-real-ip": "1.2.3.4", "sec-fetch-dest": dest });

  it.each([
    ["/referral?code=JESS10", "image"],
    ["/ref?u=sam_eats", "iframe"],
  ])("writes nothing for %s loaded as %s, with the same redirect", async (path, dest) => {
    const embedded = await visit(path, from(dest));
    expect(db.referral_clicks).toEqual([]);
    expect(embedded).toEqual(await visit(path));
  });

  it("records a request for a document", async () => {
    await visit("/ref?u=sam_eats", from("document"));
    expect(db.referral_clicks).toHaveLength(1);
  });
});

describe("new rows per visitor are capped", () => {
  const usernames = Array.from({ length: CAP + 1 }, (_, i) => `friend_${i}`);

  beforeEach(() => {
    db.profiles = usernames.map((username) => ({ username }));
  });

  async function visitAll(names: string[]) {
    for (const name of names) await visit(`/ref?u=${name}`);
  }

  it("is ten an hour", () => {
    expect(CAP).toBe(10);
  });

  it("stops creating rows at the cap, with the same redirect", async () => {
    const first = await visit(`/ref?u=${usernames[0]}`);
    await visitAll(usernames.slice(1, CAP));
    const over = await visit(`/ref?u=${usernames[CAP]}`);

    expect(db.referral_clicks.map((r) => r.code)).toEqual(usernames.slice(0, CAP));
    expect(over).toEqual(first);
  });

  it("counts codes and usernames against one allowance", async () => {
    await visitAll(usernames.slice(0, CAP));
    await visit("/referral?code=JESS10");
    expect(db.referral_clicks).toHaveLength(CAP);
  });

  it("still moves an existing row forward for a repeat click at the cap", async () => {
    await visitAll(usernames.slice(0, CAP));
    const earlier = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    db.referral_clicks[0].created_at = earlier;

    await visit(`/ref?u=${usernames[0]}`);

    expect(db.referral_clicks).toHaveLength(CAP);
    expect(Date.parse(String(db.referral_clicks[0].created_at))).toBeGreaterThan(Date.parse(earlier));
  });

  it("forgets rows older than an hour", async () => {
    await visitAll(usernames.slice(0, CAP));
    const old = new Date(Date.now() - 61 * 60 * 1000).toISOString();
    for (const row of db.referral_clicks) row.created_at = old;

    await visit(`/ref?u=${usernames[CAP]}`);

    expect(db.referral_clicks).toHaveLength(CAP + 1);
  });

  it("is counted per address", async () => {
    await visitAll(usernames.slice(0, CAP));
    await visit(`/ref?u=${usernames[CAP]}`, { "x-real-ip": "5.6.7.8" });
    expect(db.referral_clicks).toHaveLength(CAP + 1);
  });

  it.each(["error", "missing"] as const)(
    "creates no row when the allowance cannot be read (%s)",
    async (mode) => {
      const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
      try {
        failures.count = mode;
        const result = await visit(`/ref?u=${usernames[0]}`);

        expect(result).toEqual({ status: 302, location: "https://crumbify.co.uk/" });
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

  it("takes x-vercel-forwarded-for over a different x-real-ip", async () => {
    await visit("/ref?u=sam_eats", { "x-real-ip": "198.51.100.9", "x-vercel-forwarded-for": "203.0.113.7" });
    expect(db.referral_clicks.map((r) => r.ip_hash)).toEqual([hashOf("203.0.113.7")]);
  });

  it("falls back to the first x-forwarded-for entry", async () => {
    await visit("/ref?u=sam_eats", { "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
    expect(db.referral_clicks.map((r) => r.ip_hash)).toEqual([hashOf("203.0.113.7")]);
  });
});
