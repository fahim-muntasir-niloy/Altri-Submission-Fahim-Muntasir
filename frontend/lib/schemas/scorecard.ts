import { z } from "zod";

// Mirrors ScoreIn: a finite number within ±10^12.
export const scoreSchema = z.object({
  value: z
    .string()
    .trim()
    .min(1, "Enter a score")
    .refine((text) => Number.isFinite(Number(text)), "Enter a number")
    .refine((text) => Math.abs(Number(text)) <= 10 ** 12, "That number is too large"),
});

export type ScoreValues = z.infer<typeof scoreSchema>;
