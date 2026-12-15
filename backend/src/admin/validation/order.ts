
import { z } from "zod";

export const orderFiltersSchema = z.object({
  query: z.object({
    status: z
      .enum([
        "pending",
        "confirmed",
        "preparing",
        "ready",
        "completed",
        "cancelled",
      ])
      .optional(),
    paymentStatus: z
      .enum(["pending", "paid", "failed", "refunded"])
      .optional(),
  }),
});

export const orderIdSchema = z.object({
  params: z.object({
    id: z
      .string()
      .regex(/^[1-9]\d*$/, "Order ID must be a positive integer."),
  }),
});
