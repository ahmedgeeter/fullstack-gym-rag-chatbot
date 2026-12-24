import { z } from "zod";

export const orderQuerySchema = z.object({
  email: z.string().email(),
  orderNumber: z.string().min(1),
});
