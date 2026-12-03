import { z } from "zod";

export const sendMessageValidator = z.object({
  fileId: z.string().trim().min(1).max(64),
  message: z.string().trim().min(1, "Message cannot be empty.").max(4000),
});