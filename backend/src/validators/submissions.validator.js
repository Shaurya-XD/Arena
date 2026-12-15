import { Buffer } from "node:buffer";
import { z } from "zod";

export const createSubmissionSchema = z.strictObject({
    problem_slug: z.string().max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    language: z.literal("cpp17").default("cpp17"),
    source_code: z.string()
        .refine((source) => source.trim().length > 0, "Source code is required")
        .refine((source) => !source.includes("\0"), "Source code cannot contain NUL bytes")
        .refine(
            (source) => Buffer.byteLength(source, "utf8") <= 65536,
            "Source code exceeds 65,536 bytes"
        )
});