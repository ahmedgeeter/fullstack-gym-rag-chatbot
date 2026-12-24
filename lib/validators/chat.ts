import { z } from "zod";

const MAX_TURNS = 10;

export const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        // Only these roles, so a visitor cannot send system instructions.
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(4000),
      })
    )
    .min(1)
    .transform((messages) => messages.slice(-MAX_TURNS))
    .refine((messages) => messages[messages.length - 1].role === "user", {
      message: "The last message must come from the user.",
    }),
});
