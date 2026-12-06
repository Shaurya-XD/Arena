import pool from "../db/pool.js";

import { lstat, open, readFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";

export const listProblems = async (req, res) => {
    const result = await pool.query(`
        SELECT slug, title
        FROM problems
        WHERE visibility = 'published'
        ORDER BY slug
    `);

    return res.status(200).json({
        problems: result.rows
    });
};

export const getProblemBySlug = async (req, res) => {
    const problemResult = await pool.query(
        `SELECT id, slug, title, statement_md, time_limit_ms, memory_limit_mb
         FROM problems
         WHERE slug = $1 AND visibility = 'published'`,
        [req.params.slug]
    );

    if (problemResult.rowCount === 0) {
        return res.status(404).json({ message: "Problem not found" });
    }

    const { id, ...problem } = problemResult.rows[0];

    const sampleResult = await pool.query(
        `SELECT position, input_key, output_key
         FROM test_cases
         WHERE problem_id = $1 AND is_sample = TRUE
         ORDER BY position`,
        [id]
    );

    const problemDir = getProblemDataDirectory(problem.slug);

    const samples = await Promise.all(
        sampleResult.rows.map(async (sample) => ({
            position: sample.position,
            input: await readFile(join(problemDir, sample.input_key), "utf8"),
            output: await readFile(join(problemDir, sample.output_key), "utf8")
        }))
    );

    return res.status(200).json({ problem, samples });
};

export const createProblem = async (req, res) => {
    const { slug, title, statement_md, time_limit_ms, memory_limit_mb } = req.body;

    try {
        const result = await pool.query(
            `INSERT INTO problems
                (slug, title, statement_md, time_limit_ms, memory_limit_mb, created_by)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING slug, title, visibility`,
            [slug, title, statement_md, time_limit_ms, memory_limit_mb, req.user.id]
        );

        return res.status(201).json({ problem: result.rows[0] });
    } catch (error) {
        if (error.code === "23505" && error.constraint === "problems_slug_key") {
            return res.status(409).json({ message: "Problem slug already exists" });
        }

        throw error;
    }
};

export const createTestCase = async (req, res) => {
    const { position, is_sample, input_key, output_key } = req.body;

    try {
        const result = await pool.query(
            `WITH draft_problem AS (
                SELECT id
                FROM problems
                WHERE slug = $1 AND visibility = 'draft'
                FOR UPDATE
             )
             INSERT INTO test_cases
                (problem_id, position, is_sample, input_key, output_key)
             SELECT id, $2, $3, $4, $5
             FROM draft_problem
             RETURNING position, is_sample`,
            [req.params.slug, position, is_sample, input_key, output_key]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ message: "Draft problem not found" });
        }

        return res.status(201).json({ test_case: result.rows[0] });
    } catch (error) {
        if (
            error.code === "23505"
            && error.constraint === "test_cases_problem_position_unique"
        ) {
            return res.status(409).json({ message: "Test case position already exists" });
        }

        throw error;
    }
};

const getProblemDataDirectory = (slug) => {
    const dataRoot = process.env.PROBLEM_DATA_ROOT;

    if (!dataRoot || !isAbsolute(dataRoot)) {
        throw new Error("PROBLEM_DATA_ROOT must be an absolute path");
    }

    return join(dataRoot, slug);
};

const canOpenTestFile = async (filePath) => {
    try {
        const entry = await lstat(filePath);
        if (!entry.isFile()) {
            return false;
        }

        const file = await open(filePath, "r");
        await file.close();
        return true;
    } catch (error) {
        if (["ENOENT", "ENOTDIR", "EACCES", "EPERM"].includes(error.code)) {
            return false;
        }

        throw error;
    }
};

export const publishProblem = async (req, res) => {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const draftResult = await client.query(
            `SELECT id, slug
             FROM problems
             WHERE slug = $1 AND visibility = 'draft'
             FOR UPDATE`,
            [req.params.slug]
        );

        if (draftResult.rowCount === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({ message: "Draft problem not found" });
        }

        const draft = draftResult.rows[0];
        const caseResult = await client.query(
            `SELECT position, input_key, output_key
             FROM test_cases
             WHERE problem_id = $1
             ORDER BY position`,
            [draft.id]
        );

        if (caseResult.rowCount === 0) {
            await client.query("ROLLBACK");
            return res.status(409).json({
                message: "Add at least one test case before publishing"
            });
        }

        const problemDir = getProblemDataDirectory(draft.slug);

        for (const testCase of caseResult.rows) {
            const inputReady = await canOpenTestFile(join(problemDir, testCase.input_key));
            const outputReady = await canOpenTestFile(join(problemDir, testCase.output_key));

            if (!inputReady || !outputReady) {
                await client.query("ROLLBACK");
                return res.status(409).json({
                    message: `Test case ${testCase.position} has missing or unreadable files`
                });
            }
        }

        const published = await client.query(
            `UPDATE problems
             SET visibility = 'published'
             WHERE id = $1
             RETURNING slug, visibility`,
            [draft.id]
        );

        await client.query("COMMIT");
        return res.status(200).json({ problem: published.rows[0] });
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};