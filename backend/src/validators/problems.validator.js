import { z } from "zod";

export const createProblemSchema = z.strictObject({
    slug: z.string().max(100).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: z.string().trim().min(1).max(200),
    statement_md: z.string().max(64_000).refine(
        (statement) => statement.trim().length > 0,
        { message: "Problem statement is required" }
    ),
    time_limit_ms: z.number().int().min(1).max(2_147_483_647),
    memory_limit_mb: z.number().int().min(1).max(2_147_483_647)
});

export const createTestCaseSchema = z.strictObject({
    position: z.number().int().min(1).max(2_147_483_647),
    is_sample: z.boolean().default(false),
    input_key: z.string().max(100).regex(/^[a-z0-9][a-z0-9_-]*[.]in$/),
    output_key: z.string().max(100).regex(/^[a-z0-9][a-z0-9_-]*[.]out$/)
});