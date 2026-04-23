import { z } from "zod";

const VALID_REGISTRATION_TYPES = [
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

export const KybSubmitSchema = z
  .object({
    registrationType: z
      .enum(VALID_REGISTRATION_TYPES, {
        message: "Invalid business registration type",
      })
      .describe(
        "Legal structure of the business being verified. Determines applicable KYB compliance rules and document requirements. Accepted values: 'Limited Liability Company (LLC)', 'Corporation', 'Partnership', 'Sole Proprietorship', 'Limited Partnership (LP)', 'Limited Liability Partnership (LLP)', 'S Corporation', 'Non-Profit Corporation', 'Professional Corporation', 'Other'.",
      ),
    registrationNo: z
      .string()
      .min(1, "Registration number is required")
      .trim()
      .regex(
        /^\d{8}$/,
        "Registration number must be exactly 8 digits",
      )
      .describe(
        "Official registration number issued by the government authority that incorporated the business. Exactly 8 numeric digits.",
      ),
  })
  .describe(
    "Know Your Business (KYB) submission payload. Captures the business's legal structure and official registration number for identity verification. Supporting documents (certificate of incorporation, etc.) are uploaded separately via multipart form.",
  );

export type KybSubmitInput = z.infer<typeof KybSubmitSchema>;

export const KYB_FILE_CONSTRAINTS = {
  maxSizeBytes: 5 * 1024 * 1024,
  allowedMimeTypes: [
    "image/png",
    "image/jpeg",
    "image/svg+xml",
    "image/gif",
    "application/pdf",
  ],
} as const;
