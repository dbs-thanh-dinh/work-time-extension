import { describe, it, expect, vi, afterEach } from "vitest";
import { withTimeout } from "../utils/with-timeout.js";

describe("withTimeout", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("resolves with the promise value when it settles in time", async () => {
    await expect(withTimeout(Promise.resolve("ok"), 1000, "fallback")).resolves.toBe("ok");
  });

  it("resolves with the fallback when the promise never settles", async () => {
    vi.useFakeTimers();
    const pending = new Promise<string>(() => {});

    const result = withTimeout(pending, 1500, "fallback");
    await vi.advanceTimersByTimeAsync(1500);

    await expect(result).resolves.toBe("fallback");
  });

  it("passes rejections through instead of hiding them", async () => {
    const failing = Promise.reject(new Error("denied"));

    await expect(withTimeout(failing, 1000, "fallback")).rejects.toThrow("denied");
  });

  it("does not wait for the timer once the promise has settled", async () => {
    vi.useFakeTimers();

    const result = withTimeout(Promise.resolve("fast"), 1500, "fallback");

    await expect(result).resolves.toBe("fast");
    expect(vi.getTimerCount()).toBe(0);
  });
});
