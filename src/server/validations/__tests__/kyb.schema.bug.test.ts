/**
 * Bug Condition Exploration Test
 *
 * Property 1: Bug Condition — Permissive Regex Accepts Invalid Registration Numbers
 *
 * These tests assert the EXPECTED (correct) behavior: inputs that are NOT exactly
 * 8 numeric digits should be rejected with "Registration number must be exactly 8 digits".
 *
 * On UNFIXED code, these tests FAIL — which CONFIRMS the bug exists.
 * The failing test cases are the counterexamples that prove the bug.
 *
 * Validates: Requirements 1.1, 1.2, 1.3, 1.4
 */

import { describe, it, expect } from "vitest";
import { KybSubmitSchema } from "../kyb.schema";

const VALID_REGISTRATION_TYPE = "Corporation";
const EXPECTED_ERROR = "Registration number must be exactly 8 digits";

function getErrorMessages(result: ReturnType<typeof KybSubmitSchema.safeParse>): string[] {
  if (result.success) return [];
  return result.error.issues.map((i) => i.message);
}

describe("KybSubmitSchema — Bug Condition: invalid registrationNo inputs should be rejected", () => {
  it('rejects "ABC-123" (letters with hyphen)', () => {
    const result = KybSubmitSchema.safeParse({
      registrationType: VALID_REGISTRATION_TYPE,
      registrationNo: "ABC-123",
    });
    expect(result.success).toBe(false);
    expect(getErrorMessages(result)).toContain(EXPECTED_ERROR);
  });

  it('rejects "AB123456" (8 chars but contains letters)', () => {
    const result = KybSubmitSchema.safeParse({
      registrationType: VALID_REGISTRATION_TYPE,
      registrationNo: "AB123456",
    });
    expect(result.success).toBe(false);
    expect(getErrorMessages(result)).toContain(EXPECTED_ERROR);
  });

  it('rejects "1234-5678" (9 chars with hyphen)', () => {
    const result = KybSubmitSchema.safeParse({
      registrationType: VALID_REGISTRATION_TYPE,
      registrationNo: "1234-5678",
    });
    expect(result.success).toBe(false);
    expect(getErrorMessages(result)).toContain(EXPECTED_ERROR);
  });

  it('rejects "123456789" (9 digits)', () => {
    const result = KybSubmitSchema.safeParse({
      registrationType: VALID_REGISTRATION_TYPE,
      registrationNo: "123456789",
    });
    expect(result.success).toBe(false);
    expect(getErrorMessages(result)).toContain(EXPECTED_ERROR);
  });
});
