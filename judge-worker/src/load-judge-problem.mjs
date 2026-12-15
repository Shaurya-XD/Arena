export const loadJudgeProblem = async (db, problemId) => {
    const { rows } = await db.query(
        `SELECT p.slug, p.time_limit_ms, p.memory_limit_mb,
                tc.position, tc.input_key, tc.output_key
         FROM problems AS p
         JOIN test_cases AS tc ON tc.problem_id = p.id
         WHERE p.id = $1 AND p.visibility = 'published'
         ORDER BY tc.position`,
        [problemId]
    );

    if (rows.length === 0) {
        throw new Error(`No test cases found for published problem ${problemId}`);
    }

    const problem = rows[0];

    return {
        slug: problem.slug,
        timeLimitMs: problem.time_limit_ms,
        memoryLimitMb: problem.memory_limit_mb,
        testCases: rows.map((row) => ({
            position: row.position,
            inputKey: row.input_key,
            outputKey: row.output_key
        }))
    };
};