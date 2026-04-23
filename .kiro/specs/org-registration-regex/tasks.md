# Implementation Plan

- [x] 1. Write bug condition exploration test
  - **Property 1: Bug Condition** - Permissive Regex Accepts Invalid Registration Numbers
  - **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists
  - **DO NOT attempt to fix the test or the code when it fails**
  - **NOTE**: This test encodes the expected behavior - it will validate the fix when it passes after implementation
  - **GOAL**: Surface counterexamples that demonstrate the bug exists
  - **Scoped PBT Approach**: Scope the property to the concrete failing cases identified in the design (inputs satisfying `isBugCondition` — NOT exactly 8 numeric digits but passing the current permissive regex)
  - Create a test file at `src/server/validations/__tests__/kyb.schema.bug.test.ts`
  - For each of the following inputs, assert that `KybSubmitSchema.safeParse({ registrationType: "Corporation", registrationNo: <value> })` returns `success: false` with error message "Registration number must be exactly 8 digits":
    - `"ABC-123"` — letters with hyphen; passes current regex, should be rejected
    - `"AB123456"` — 8 chars but contains letters; passes current regex, should be rejected
    - `"1234-5678"` — 9 chars with hyphen; passes current regex, should be rejected
    - `"123456789"` — 9 digits; passes current regex, should be rejected
  - Run test on UNFIXED code
  - **EXPECTED OUTCOME**: Test FAILS (this is correct — it proves the bug exists)
  - Document counterexamples found (e.g. `KybSubmitSchema.safeParse({ registrationType: "Corporation", registrationNo: "ABC-123" })` returns `success: true` instead of `false`)
  - Mark task complete when test is written, run, and failure is documented
  - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [x] 2. Write preservation property tests (BEFORE implementing fix)
  - **Property 2: Preservation** - Existing Valid and Invalid Behaviors Unchanged
  - **IMPORTANT**: Follow observation-first methodology
  - Create a test file at `src/server/validations/__tests__/kyb.schema.preservation.test.ts`
  - Observe on UNFIXED code:
    - `KybSubmitSchema.safeParse({ registrationType: "Corporation", registrationNo: "" })` returns `success: false` with "Registration number is required"
    - `KybSubmitSchema.safeParse({ registrationType: "Corporation", registrationNo: "12345678" })` returns `success: true`
    - `KybSubmitSchema.safeParse({ registrationType: "InvalidType", registrationNo: "12345678" })` returns `success: false` with "Invalid business registration type"
  - Write property-based tests (using fast-check or similar) capturing:
    - For all strings matching `/^\d{8}$/` (valid 8-digit inputs), schema accepts them
    - For all empty strings, schema returns "Registration number is required"
    - `registrationType` validation fails independently for invalid enum values regardless of `registrationNo`
  - Run tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests PASS (this confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 3. Fix the permissive registrationNo regex

  - [x] 3.1 Implement the fix in `src/server/validations/kyb.schema.ts`
    - Replace `.regex(/^[A-Z0-9][A-Z0-9\-\/]{1,98}[A-Z0-9]$/i, ...)` with `.regex(/^\d{8}$/, "Registration number must be exactly 8 digits")`
    - Remove the `.max(100, ...)` call — the new regex enforces exactly 8 characters, making it redundant
    - Update the `.describe()` text from "Letters, digits, hyphens, and slashes only. Max 100 characters." to "Exactly 8 numeric digits"
    - _Bug_Condition: `isBugCondition(input)` where `NOT /^\d{8}$/.test(input) AND /^[A-Z0-9][A-Z0-9\-\/]{1,98}[A-Z0-9]$/i.test(input)`_
    - _Expected_Behavior: `KybSubmitSchema.safeParse({ registrationNo: input })` returns `success: false` with error "Registration number must be exactly 8 digits" for all bug-condition inputs_
    - _Preservation: empty string → "Registration number is required"; valid 8-digit → accepted; invalid registrationType → fails independently_
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 3.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Permissive Regex Accepts Invalid Registration Numbers
    - **IMPORTANT**: Re-run the SAME test from task 1 — do NOT write a new test
    - The test from task 1 encodes the expected behavior
    - When this test passes, it confirms the expected behavior is satisfied
    - Run `src/server/validations/__tests__/kyb.schema.bug.test.ts` on the FIXED code
    - **EXPECTED OUTCOME**: Test PASSES (confirms bug is fixed)
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [x] 3.3 Verify preservation tests still pass
    - **Property 2: Preservation** - Existing Valid and Invalid Behaviors Unchanged
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests
    - Run `src/server/validations/__tests__/kyb.schema.preservation.test.ts` on the FIXED code
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)
    - Confirm all preservation assertions still hold after the regex change

- [x] 4. Checkpoint - Ensure all tests pass
  - Run the full test suite for the validations module
  - Confirm both `kyb.schema.bug.test.ts` and `kyb.schema.preservation.test.ts` pass
  - Ensure no other tests in the project are broken by the schema change
  - Ask the user if any questions arise
