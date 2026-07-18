import { z } from "zod";

export const quizAttemptSchema = z.object({
  answers: z.array(z.number().int().min(0)).min(1, "Answer at least one question."),
});
