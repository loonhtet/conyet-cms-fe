import { z } from "zod";

export const adminPasswordSchema = z.string()
  .min(8, "Password must be at least 8 characters");
