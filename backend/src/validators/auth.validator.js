import { z } from "zod";

const emailSchema = z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Email is too long")
    .pipe(z.email({ error: "Invalid email address" }));

export const registerSchema = z.strictObject({
    handle: z
        .string()
        .trim()
        .toLowerCase()
        .min(3, "Handle must contain at least 3 characters")
        .max(30, "Handle cannot exceed 30 characters")
        .regex(
            /^[a-z0-9_]+$/,
            "Handle can only contain letters, numbers and underscores"
        ),

    email: emailSchema,

    password: z
        .string()
        .min(15, "Password must contain at least 15 characters")
        .max(128, "Password cannot exceed 128 characters")
});

export const loginSchema = z.strictObject({
    email: emailSchema,

    password: z
        .string()
        .min(1, "Password is required")
        .max(128, "Password cannot exceed 128 characters")
});