import { beforeEach, describe, expect, it } from "vitest";
import { resolveAccountType } from "@/lib/auth/session";
import {
  completeProfileSchema,
  joinCohortSchema,
  updateNameSchema,
} from "@/lib/validation/schemas";
import {
  checkRateLimit,
  resetInMemoryRateLimit,
} from "@/lib/security/rate-limit";

describe("Phase 2 Auth, Validation & Rate Limiting", () => {
  beforeEach(() => {
    resetInMemoryRateLimit();
  });

  it("resolves account types accurately for teacher, treatment, control, and general students", () => {
    expect(resolveAccountType("teacher", null)).toBe("teacher");
    expect(resolveAccountType("student", null)).toBe("umum");
    expect(
      resolveAccountType("student", {
        id: "c1",
        name: "X-A",
        group_type: "treatment",
        is_active: true,
      })
    ).toBe("eksperimen");
    expect(
      resolveAccountType("student", {
        id: "c2",
        name: "X-B",
        group_type: "control",
        is_active: true,
      })
    ).toBe("kontrol");
  });

  it("validates onboarding consent and rejects missing consent", () => {
    const valid = completeProfileSchema.safeParse({
      full_name: "Rani Kusuma",
      consent_accepted: true,
      consent_version: "v1.0-2026-12",
    });
    expect(valid.success).toBe(true);

    const noConsent = completeProfileSchema.safeParse({
      full_name: "Rani Kusuma",
      consent_accepted: false,
      consent_version: "v1.0-2026-12",
    });
    expect(noConsent.success).toBe(false);
  });

  it("validates join code format and normalizes to uppercase", () => {
    const parsed = joinCohortSchema.safeParse({ join_code: " xa2026ab " });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.join_code).toBe("XA2026AB");
    }

    const bad = joinCohortSchema.safeParse({ join_code: "12" });
    expect(bad.success).toBe(false);
  });

  it("validates full_name updates without allowing empty names", () => {
    expect(updateNameSchema.safeParse({ full_name: "Budi" }).success).toBe(true);
    expect(updateNameSchema.safeParse({ full_name: "A" }).success).toBe(false);
  });

  it("enforces rate limits on repeated cohort join attempts", async () => {
    for (let i = 0; i < 5; i++) {
      const res = await checkRateLimit({
        key: "student-1",
        action: "cohort_join_test",
        maxRequests: 5,
        windowSeconds: 300,
      });
      expect(res.allowed).toBe(true);
    }

    const blocked = await checkRateLimit({
      key: "student-1",
      action: "cohort_join_test",
      maxRequests: 5,
      windowSeconds: 300,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});
