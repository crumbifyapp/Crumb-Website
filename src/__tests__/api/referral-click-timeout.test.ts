/**
 * @jest-environment node
 *
 * A database that never answers must not hold the click write open. Runs the real Supabase client
 * over a fetch that only settles when its signal aborts.
 */

import { recordReferralClick } from "../../lib/referral-click";

describe("recordReferralClick with a database that does not answer", () => {
  const realFetch = global.fetch;

  beforeEach(() => {
    process.env.SUPABASE_URL = "https://test.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
    process.env.REFERRAL_IP_SALT = "test-salt";
  });

  afterEach(() => {
    global.fetch = realFetch;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.REFERRAL_IP_SALT;
  });

  it("gives up after three seconds and logs the failure without personal data", async () => {
    global.fetch = jest.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        })
    );
    const errorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const request = new Request("https://crumbify.co.uk/ref?u=sam_eats", {
      headers: { "x-real-ip": "203.0.113.7" },
    });
    try {
      const started = Date.now();
      await recordReferralClick(request, { kind: "username", value: "sam_eats" }, "ios");

      expect(Date.now() - started).toBeGreaterThanOrEqual(2900);
      expect(errorSpy).toHaveBeenCalledWith("referral target lookup failed:", expect.any(String));
      const logged = errorSpy.mock.calls.flat().join(" ");
      expect(logged).not.toContain("203.0.113.7");
      expect(logged).not.toContain("sam_eats");
    } finally {
      errorSpy.mockRestore();
    }
  }, 6000);
});
