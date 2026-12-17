import pool from "../db/pool.js";

export const createSubmission = async (req, res) => {
    const { problem_slug, language, source_code } = req.body;

    const result = await pool.query(
        `INSERT INTO submissions (user_id, problem_id, language, source_code)
         SELECT $1, id, $2, $3
         FROM problems
         WHERE slug = $4 AND visibility = 'published'
         RETURNING id, status, created_at`,
        [req.user.id, language, source_code, problem_slug]
    );

    if (result.rowCount === 0) {
        return res.status(404).json({ message: "Problem not found" });
    }

    return res.status(201).json({ submission: result.rows[0] });
};

export const getSubmission = async (req, res) => {
    res.set("Cache-Control", "no-store"); // Avoids the respose from being cacahed

    const rawId = req.params.id;
    const submissionId = Number(rawId);

    if (!/^[1-9][0-9]{0,9}$/.test(rawId) || submissionId > 2_147_483_647) {
        return res.status(400).json({ message: "Invalid submission ID" });
    }

    const result = await pool.query(
        `SELECT s.id, p.slug AS problem_slug, s.language, s.status, s.verdict,
                s.failed_test_position, s.created_at, s.finished_at
         FROM submissions AS s
         JOIN problems AS p ON p.id = s.problem_id
         WHERE s.id = $1
           AND (s.user_id = $2 OR $3::boolean)`,
        [submissionId, req.user.id, req.user.role === "admin"]
    );

    if (result.rowCount === 0) {
        return res.status(404).json({ message: "Submission not found" });
    }

    return res.status(200).json({ submission: result.rows[0] });
};

export const listMySubmissions = async (req, res) => {
    res.set("Cache-Control", "no-store");

    const { rows } = await pool.query(
        `SELECT s.id, p.slug AS problem_slug, p.title AS problem_title,
                s.status, s.verdict, s.created_at
         FROM submissions AS s
         JOIN problems AS p ON p.id = s.problem_id
         WHERE s.user_id = $1
         ORDER BY s.created_at DESC, s.id DESC
         LIMIT 20`,
        [req.user.id]
    );

    return res.status(200).json({ submissions: rows });
};