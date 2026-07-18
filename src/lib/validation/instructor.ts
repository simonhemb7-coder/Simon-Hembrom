import { z } from "zod";
import { CATEGORIES, DIFFICULTIES } from "@/lib/constants";

export const courseCreateSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(120),
  subtitle: z.string().trim().max(160).optional(),
  description: z.string().trim().min(10, "Add a longer description.").max(4000),
  category: z.enum(CATEGORIES),
  difficulty: z.enum(DIFFICULTIES),
  priceRupees: z.number().min(0).max(100000),
  isFree: z.boolean().default(false),
  coverEmoji: z.string().trim().min(1).max(8).default("🎓"),
  coverColorFrom: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#2E2318"),
  coverColorTo: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default("#C9A227"),
});

export const courseUpdateSchema = courseCreateSchema.partial();

export const moduleCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
});

export const moduleUpdateSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  order: z.number().int().min(0).optional(),
});

export const lessonCreateSchema = z.object({
  title: z.string().trim().min(2).max(150),
  content: z.string().trim().min(10).max(8000),
  durationMinutes: z.number().int().min(1).max(600).default(10),
  videoUrl: z.string().trim().url().optional().or(z.literal("")),
});

export const lessonUpdateSchema = lessonCreateSchema.partial().extend({
  order: z.number().int().min(0).optional(),
});

export const quizUpsertSchema = z.object({
  title: z.string().trim().min(2).max(150),
  passPercentage: z.number().int().min(1).max(100).default(70),
  questions: z
    .array(
      z.object({
        text: z.string().trim().min(3).max(400),
        options: z.array(z.string().trim().min(1).max(200)).min(2).max(6),
        correctIndex: z.number().int().min(0),
      })
    )
    .min(1, "Add at least one question."),
});
