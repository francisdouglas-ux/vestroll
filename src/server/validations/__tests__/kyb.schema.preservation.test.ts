/**
 * Preservation Property Tests
 *
 * Property 2: Preservation — Existing Valid and Invalid Behaviors Unchanged
 *
 * These tests capture baseline behaviors that MUST be preserved after the fix.
 * They are run on UNFIXED code first to confirm the baseline, then re-run after
 * the fix to confirm no regressions.
 *
 * EXPECTED OUTCOME on unfixed code: Tests PASS (confirms baseline behavior to preserve)
 *
 * Validates: Requirements 3.1, 3.2, 3.3
 */

import { describe, it, expect } from "vitest";
import { KybSubmitSchema } from "../kyb.schema";

const VALID_REGISTRATION_TYPE = "Corporation";

function getErrorMessages(result: ReturnType<typeof KybSubmitSchema.safeParse>): string[] {
  if (result.success) return [];
  return result.error.issues.map((i) => i.message);
}

// ─── Baseline Unit Tests ──────────────────────────────────────────────────────

describe("KybSubmitSchema — Preservation: baseline behaviors must remain unchanged", () => {
  it('empty registrationNo returns success: false with "Registration number is required"', () => {
    const result = KybSubmitSchema.safeParse({
      registrationType: VALID_REGISTRATION_TYPE,
      registrationNo: "",
    });
    expect(result.success).toBe(false);
    expect(getErrorMessages(result)).toContain("Registration number is required");
  });

  it('valid 8-digit registrationNo "12345678" returns success: true', () => {
    const result = KybSubmitSchema.safeParse({
      registrationType: VALID_REGISTRATION_TYPE,
      registrationNo: "12345678",
    });
    expect(result.success).toBe(true);
  });

  it('invalid registrationType returns success: false with "Invalid business registration type"', () => {
    const result = KybSubmitSchema.safeParse({
      registrationType: "InvalidType",
      registrationNo: "12345678",
    });
    expect(result.success).toBe(false);
    expect(getErrorMessages(result)).toContain("Invalid business registration type");
  });

  it("invalid registrationType fails independently regardless of registrationNo value", () => {
    // Even with a valid registrationNo, an invalid registrationType must still fail
    const withValid = KybSubmitSchema.safeParse({
      registrationType: "InvalidType",
      registrationNo: "12345678",
    });
    expect(withValid.success).toBe(false);
    expect(getErrorMessages(withValid)).toContain("Invalid business registration type");

    // Also fails when registrationNo is empty
    const withEmpty = KybSubmitSchema.safeParse({
      registrationType: "InvalidType",
      registrationNo: "",
    });
    expect(withEmpty.success).toBe(false);
    expect(getErrorMessages(withEmpty)).toContain("Invalid business registration type");
  });
});

// ─── Property-Based Boundary Tests (manual, no fast-check) ───────────────────
// fast-check is not installed; we cover the property space with representative
// boundary values and a generated sweep of all 8-digit strings.

describe("KybSubmitSchema — Property: all /^\\d{8}$/ strings are accepted", () => {
  // Boundary values
  const boundaryEightDigitInputs = [
    "00000000", // all zeros
    "99999999", // all nines
    "12345678", // sequential
    "87654321", // reverse sequential
    "00000001", // min non-zero
    "10000000", // leading one
    "01234567", // leading zero
  ];

  for (const registrationNo of boundaryEightDigitInputs) {
    it(`accepts "${registrationNo}" (valid 8-digit string)`, () => {
      const result = KybSubmitSchema.safeParse({
        registrationType: VALID_REGISTRATION_TYPE,
        registrationNo,
      });
      expect(result.success).toBe(true);
    });
  }

  // Sweep: sample 20 evenly-spaced values across the 8-digit range
  it("accepts a representative sample of 8-digit strings across the full range", () => {
    const step = Math.floor(99999999 / 20);
    for (let i = 0; i <= 20; i++) {
      const n = i * step;
      const registrationNo = String(n).padStart(8, "0");
      const result = KybSubmitSchema.safeParse({
        registrationType: VALID_REGISTRATION_TYPE,
        registrationNo,
      });
      expect(result.success).toBe(true);
    }
  });
});

describe("KybSubmitSchema — Property: empty string always returns 'Registration number is required'", () => {
  it('empty string with any valid registrationType returns "Registration number is required"', () => {
    const validTypes = [
      "Limited Liability Company (LLC)",
      "Corporation",
      "Partnership",
      "Sole Proprietorship",
      "Limited Partnership (LP)",
      "Limited Liability Partnership (LLP)",
      "S Corporation",
      "Non-Profit Corporation",
      "Professional Corporation",
      "Other",
    ] as const;

    for (const registrationType of validTypes) {
      const result = KybSubmitSchema.safeParse({
        registrationType,
        registrationNo: "",
      });
      expect(result.success).toBe(false);
      expect(getErrorMessages(result)).toContain("Registration number is required");
    }
  });
});

describe("KybSubmitSchema — Property: invalid registrationType fails independently", () => {
  const invalidTypes = [
    "InvalidType",
    "LLC",
    "Corp",
    "random string",
    "123",
    "",
  ];

  for (const registrationType of invalidTypes) {
    it(`registrationType "${registrationType}" fails with "Invalid business registration type"`, () => {
      const result = KybSubmitSchema.safeParse({
        registrationType,
        registrationNo: "12345678", // valid registrationNo — should not affect this error
      });
      expect(result.success).toBe(false);
      expect(getErrorMessages(result)).toContain("Invalid business registration type");
    });
  }
});
