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

function fakeFrom(table: keyof typeof db) {
  return {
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
