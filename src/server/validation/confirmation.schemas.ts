import { z } from "zod";

export const confirmationIdSchema = z.string().uuid("Invalid confirmation id format.");
