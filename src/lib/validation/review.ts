import { z } from "zod";

export const reviewSchema = z.object({
  rating: z.number().int().min(1, "Pick a star rating.").max(5),
  comment: z.string().trim().min(3, "Say a little more about your experience.").max(600),
});
