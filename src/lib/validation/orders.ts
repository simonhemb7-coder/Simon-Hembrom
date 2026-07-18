import { z } from "zod";

export const createOrderSchema = z.object({
  courseSlug: z.string().min(1),
});

export const verifyPaymentSchema = z.object({
  gatewayPaymentId: z.string().min(1),
  gatewaySignature: z.string().min(1),
});

export const simulatePaymentSchema = z.object({
  outcome: z.enum(["success", "failure"]),
  method: z.enum(["upi", "card", "netbanking", "wallet"]),
});
