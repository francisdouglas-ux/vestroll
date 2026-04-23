# Bugfix Requirements Document

## Introduction

The `registrationNo` field in `src/server/validations/kyb.schema.ts` uses a permissive regex that accepts any alphanumeric string with hyphens or slashes. This means inputs like `ABC-123` pass validation when the field should only accept exactly 8 numeric digits (e.g. `12345678`). The fix replaces the existing regex with a strict 8-digit numeric pattern.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a user submits a registration number containing letters (e.g. `ABC-123`) THEN the system accepts it without a validation error
1.2 WHEN a user submits a registration number with fewer than 8 digits (e.g. `1234`) THEN the system accepts it without a validation error
1.3 WHEN a user submits a registration number with more than 8 digits (e.g. `123456789`) THEN the system accepts it without a validation error
1.4 WHEN a user submits a registration number containing hyphens or slashes (e.g. `1234-5678`) THEN the system accepts it without a validation error

### Expected Behavior (Correct)

2.1 WHEN a user submits a registration number containing letters (e.g. `ABC-123`) THEN the system SHALL return a validation error with the message "Registration number must be exactly 8 digits"
2.2 WHEN a user submits a registration number with fewer than 8 digits (e.g. `1234`) THEN the system SHALL return a validation error with the message "Registration number must be exactly 8 digits"
2.3 WHEN a user submits a registration number with more than 8 digits (e.g. `123456789`) THEN the system SHALL return a validation error with the message "Registration number must be exactly 8 digits"
2.4 WHEN a user submits a registration number containing hyphens or slashes (e.g. `1234-5678`) THEN the system SHALL return a validation error with the message "Registration number must be exactly 8 digits"
2.5 WHEN a user submits a registration number that is exactly 8 numeric digits (e.g. `12345678`) THEN the system SHALL accept it as valid

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a valid 8-digit numeric registration number is submitted THEN the system SHALL CONTINUE TO pass it through the `registrationType` and other KYB schema validations unchanged
3.2 WHEN the `registrationType` field contains an invalid value THEN the system SHALL CONTINUE TO return a validation error for that field independently of the registration number
3.3 WHEN the `registrationNo` field is empty THEN the system SHALL CONTINUE TO return the "Registration number is required" error from the existing `.min(1)` check
