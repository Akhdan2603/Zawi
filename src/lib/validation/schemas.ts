import { z } from "zod";
import { RESEARCH_CONFIG } from "@/lib/config/research";

export const updateNameSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(100, "Nama lengkap maksimal 100 karakter."),
});

export const completeProfileSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(100, "Nama lengkap maksimal 100 karakter."),
  consent_accepted: z.literal(true, {
    error: "Anda wajib menyetujui ketentuan penggunaan data penelitian.",
  }),
  consent_version: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .default(RESEARCH_CONFIG.consent.currentVersion),
});

export const joinCohortSchema = z.object({
  join_code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6,12}$/, "Kode kelas harus berupa 6–12 karakter huruf/angka."),
});
