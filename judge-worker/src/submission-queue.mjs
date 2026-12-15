const MAX_ATTEMPTS = 3;
export const LEASE_DURATION_MS = 30_000;

const LOCK_OWNED_ATTEMPT_SQL = `WITH owned_attempt AS MATERIALIZED (
    SELECT id, lease_expires_at
    FROM submissions
    WHERE id = $1
      AND status = 'JUDGING'
      AND worker_id = $2::uuid
      AND attempt_count = $3
    FOR UPDATE
)`;

export const claimNextSubmission = async (db, workerId) => {
    const { rows } = await db.query(
        `WITH candidate AS (
            SELECT id
            FROM submissions
            WHERE status = 'QUEUED'
            ORDER BY created_at, id
            LIMIT 1
            FOR UPDATE SKIP LOCKED
         )
         UPDATE submissions AS s
         SET status = 'JUDGING',
            attempt_count = s.attempt_count + 1,
            worker_id = $1::uuid,
            lease_expires_at = clock_timestamp() + ($2::integer * INTERVAL '1 millisecond')
         FROM candidate
         WHERE s.id = candidate.id
         RETURNING s.id, s.problem_id, s.language, s.source_code,
                   s.status, s.attempt_count, s.worker_id, s.lease_expires_at`,
        [workerId, LEASE_DURATION_MS]
    );

    return rows[0] ?? null;
};

export const completeSubmission = async (db, claim, judgment) => {
    const { rows } = await db.query(
        `${LOCK_OWNED_ATTEMPT_SQL},
         finished AS (
            UPDATE submissions AS s
            SET status = 'FINISHED',
                verdict = $4,
                failed_test_position = $5,
                finished_at = clock_timestamp(),
                worker_id = NULL,
                lease_expires_at = NULL
            FROM owned_attempt
            WHERE s.id = owned_attempt.id
              AND owned_attempt.lease_expires_at > clock_timestamp()
            RETURNING s.id, s.status, s.verdict, s.failed_test_position,
                      s.finished_at, s.attempt_count
         ),
         saved_results AS (
            INSERT INTO submission_results
                (submission_id, attempt_count, test_position, verdict)
            SELECT finished.id, finished.attempt_count, item.position, item.verdict
            FROM finished
            CROSS JOIN jsonb_to_recordset($6::jsonb)
                AS item(position INTEGER, verdict TEXT)
            RETURNING submission_id
         )
         SELECT id, status, verdict, failed_test_position, finished_at,
                (SELECT count(*)::integer FROM saved_results) AS test_result_count
         FROM finished`,
        [
            claim.id,
            claim.worker_id,
            claim.attempt_count,
            judgment.verdict,
            judgment.failedTestPosition,
            JSON.stringify(judgment.testResults ?? [])
        ]
    );

    return rows[0] ?? null;
};

export const renewSubmissionLease = async (db, claim) => {
    const { rows } = await db.query(
        `${LOCK_OWNED_ATTEMPT_SQL}
         UPDATE submissions AS s
         SET lease_expires_at =
             clock_timestamp() + ($4::integer * INTERVAL '1 millisecond')
         FROM owned_attempt
         WHERE s.id = owned_attempt.id
           AND owned_attempt.lease_expires_at > clock_timestamp()
         RETURNING s.id, s.lease_expires_at`,
        [claim.id, claim.worker_id, claim.attempt_count, LEASE_DURATION_MS]
    );

    return rows[0] ?? null;
};

export const recoverExpiredSubmissions = async (db) => {
    const { rows } = await db.query(
        `WITH expired_attempts AS MATERIALIZED (
            SELECT id, lease_expires_at
            FROM submissions
            WHERE status = 'JUDGING'
              AND lease_expires_at <= statement_timestamp()
            ORDER BY lease_expires_at, id
            LIMIT 100
            FOR UPDATE SKIP LOCKED
         )
         UPDATE submissions AS s
         SET status = CASE WHEN s.attempt_count >= $1 THEN 'FINISHED' ELSE 'QUEUED' END,
             verdict = CASE WHEN s.attempt_count >= $1 THEN 'SE' ELSE NULL END,
             finished_at = CASE WHEN s.attempt_count >= $1 THEN clock_timestamp() ELSE NULL END,
             worker_id = NULL,
             lease_expires_at = NULL
         FROM expired_attempts
         WHERE s.id = expired_attempts.id
           AND expired_attempts.lease_expires_at <= clock_timestamp()
         RETURNING s.id, s.status, s.attempt_count, s.verdict`,
        [MAX_ATTEMPTS]
    );

    return rows;
};