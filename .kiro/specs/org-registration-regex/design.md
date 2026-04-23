# org-registration-regex Bugfix Design

## Overview

The `registrationNo` field in `src/server/validations/kyb.schema.ts` uses a permissive regex `/^[A-Z0-9][A-Z0-9\-\/]{1,98}[A-Z0-9]$/i` that accepts alphanumeric strings with hyphens and slashes up to 100 characters. The fix replaces this with `/^\d{8}$/` to enforce exactly 8 numeric digits, and removes the now-redundant `.max(100)` constraint since the new regex already enforces a fixed length of 8.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug — when a `registrationNo` value passes the current permissive regex but should fail the strict 8-digit rule
- **Property (P)**: The desired behavior — any `registrationNo` that is not exactly 8 numeric digits SHALL be rejected with "Registration number must be exactly 8 digits"
- **Preservation**: Existing validation behavior for `registrationType`, the `.min(1)` empty-string check, and acceptance of valid 8-digit inputs that must remain unchanged
- **KybSubmitSchema**: The Zod schema in `src/server/validations/kyb.schema.ts` that validates the KYB submission payload
- **registrationNo**: The field under fix — the official registration number issued by a government authority

## Bug Details

### Bug Condition

The bug manifests when a `registrationNo` value is submitted that is NOT exactly 8 numeric digits but still satisfies the current regex `/^[A-Z0-9][A-Z0-9\-\/]{1,98}[A-Z0-9]$/i`. The schema accepts these values without error when it should reject them.

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type string (registrationNo value)
  OUTPUT: boolean

  RETURN NOT /^\d{8}$/.test(input)
         AND /^[A-Z0-9][A-Z0-9\-\/]{1,98}[A-Z0-9]$/i.test(input)
END FUNCTION
```

### Examples

- `ABC-123` — contains letters and a hyphen; current regex accepts it, correct behavior rejects it
- `AB123456` — 8 chars but contains letters; current regex accepts it, correct behavior rejects it
- `1234-5678` — 9 chars with hyphen; current regex accepts it, correct behavior rejects it
- `123456789` — 9 digits; current regex accepts it, correct behavior rejects it
- `1234` — 4 digits; current regex rejects it (too short for the `{1,98}` middle group), correct behavior also rejects it
- `12345678` — exactly 8 digits; both current and correct behavior accept it (not a bug condition)

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- WHEN `registrationNo` is empty, the `.min(1)` check SHALL CONTINUE TO return "Registration number is required"
- WHEN `registrationType` contains an invalid value, the schema SHALL CONTINUE TO return a validation error for that field independently
- WHEN `registrationNo` is exactly 8 numeric digits (e.g. `12345678`), the schema SHALL CONTINUE TO accept it as valid

**Scope:**
All inputs that are already correctly handled — empty strings, invalid `registrationType` values, and valid 8-digit numbers — must be completely unaffected by this fix. The only change in behavior is for inputs that currently pass the permissive regex but should not.

## Hypothesized Root Cause

The root cause is straightforward — the regex was written to accommodate a broad range of international registration number formats (letters, digits, hyphens, slashes) rather than the specific 8-digit numeric format required by the business rules.

1. **Overly Permissive Regex**: `/^[A-Z0-9][A-Z0-9\-\/]{1,98}[A-Z0-9]$/i` was designed for general-purpose registration numbers and does not enforce the numeric-only, fixed-length constraint
2. **Redundant Length Constraint**: `.max(100)` was paired with the regex but becomes meaningless once the regex is tightened to exactly 8 characters
3. **Stale Description**: The `.describe()` text references "Letters, digits, hyphens, and slashes only. Max 100 characters." which will also need updating to reflect the new constraint

## Correctness Properties

Property 1: Bug Condition - Invalid Registration Numbers Are Rejected

_For any_ `registrationNo` input where the bug condition holds (the value is NOT exactly 8 numeric digits), the fixed `KybSubmitSchema` SHALL reject the input and return a validation error with the message "Registration number must be exactly 8 digits".

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

Property 2: Preservation - Valid and Existing Behavior Unchanged

_For any_ input where the bug condition does NOT hold (the `registrationNo` is exactly 8 numeric digits, is empty, or the `registrationType` is invalid), the fixed `KybSubmitSchema` SHALL produce the same validation result as the original schema, preserving all existing acceptance and rejection behavior for those cases.

**Validates: Requirements 3.1, 3.2, 3.3**

## Fix Implementation

### Changes Required

**File**: `src/server/validations/kyb.schema.ts`

**Schema**: `KybSubmitSchema` — `registrationNo` field

**Specific Changes**:

1. **Replace regex**: Change `/^[A-Z0-9][A-Z0-9\-\/]{1,98}[A-Z0-9]$/i` to `/^\d{8}$/` with error message `"Registration number must be exactly 8 digits"`
2. **Remove `.max(100)`**: The new regex enforces exactly 8 characters, making the max-length check redundant
3. **Update `.describe()`**: Update the field description to reflect the new constraint ("Exactly 8 numeric digits")

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code, then verify the fix works correctly and preserves existing behavior.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm the root cause — that the permissive regex accepts inputs it should not.

**Test Plan**: Parse values through the current `KybSubmitSchema` and assert that inputs like `ABC-123`, `AB123456`, and `1234-5678` are rejected. Run these tests on the UNFIXED code to observe that they pass validation when they should not.

**Test Cases**:
1. **Letters with hyphen**: Parse `ABC-123` — will pass on unfixed code (bug confirmed)
2. **Letters only, correct length**: Parse `AB123456` — will pass on unfixed code (bug confirmed)
3. **Digits with hyphen**: Parse `1234-5678` — will pass on unfixed code (bug confirmed)
4. **Too many digits**: Parse `123456789` — will pass on unfixed code (bug confirmed)

**Expected Counterexamples**:
- `KybSubmitSchema.parse({ registrationType: "Corporation", registrationNo: "ABC-123" })` succeeds instead of throwing
- Possible causes: regex character class too broad, case-insensitive flag allows letters, no digit-only enforcement

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed schema rejects them with the correct error message.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := KybSubmitSchema_fixed.safeParse({ registrationNo: input, ... })
  ASSERT result.success === false
  ASSERT result.error contains "Registration number must be exactly 8 digits"
END FOR
```

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold, the fixed schema produces the same result as the original schema.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT KybSubmitSchema_original.safeParse(input) = KybSubmitSchema_fixed.safeParse(input)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-buggy inputs

**Test Plan**: Observe behavior on UNFIXED code first for empty strings, valid 8-digit inputs, and invalid `registrationType` values, then write property-based tests capturing that behavior.

**Test Cases**:
1. **Empty string preservation**: Verify `""` still returns "Registration number is required" after fix
2. **Valid 8-digit preservation**: Verify `12345678` still passes after fix
3. **registrationType independence**: Verify invalid `registrationType` still fails independently after fix

### Unit Tests

- Test each bug-condition example: `ABC-123`, `AB123456`, `1234-5678`, `123456789` are rejected
- Test boundary cases: `1234567` (7 digits) and `123456789` (9 digits) are rejected
- Test valid input: `12345678` is accepted
- Test empty string: `""` returns "Registration number is required"
- Test that `registrationType` validation is unaffected

### Property-Based Tests

- Generate random strings that are NOT exactly 8 numeric digits and verify all are rejected
- Generate random valid 8-digit strings (e.g. `"00000000"` to `"99999999"`) and verify all are accepted
- Generate random non-buggy inputs (empty, valid 8-digit, invalid registrationType) and verify fixed schema matches original schema behavior

### Integration Tests

- Submit a full KYB payload with `registrationNo: "ABC-123"` via the API and verify a 400 response with the correct error message
- Submit a full KYB payload with `registrationNo: "12345678"` and verify it proceeds past schema validation
- Submit a full KYB payload with an empty `registrationNo` and verify the "required" error is still returned
