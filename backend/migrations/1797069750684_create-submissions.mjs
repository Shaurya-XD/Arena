export const up = (pgm) => {
    pgm.sql(`
        CREATE TABLE submissions (
            id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id),
            problem_id INTEGER NOT NULL REFERENCES problems(id),
            language TEXT NOT NULL DEFAULT 'cpp17',
            source_code TEXT NOT NULL,

            status TEXT NOT NULL DEFAULT 'QUEUED',
            verdict TEXT,
            failed_test_position INTEGER,

            attempt_count INTEGER NOT NULL DEFAULT 0,
            worker_id UUID,
            lease_expires_at TIMESTAMPTZ,

            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            finished_at TIMESTAMPTZ,

            CONSTRAINT submissions_language_valid
                CHECK (language = 'cpp17'),
            CONSTRAINT submissions_source_size_valid
                CHECK (octet_length(source_code) BETWEEN 1 AND 65536),
            CONSTRAINT submissions_attempt_count_valid
                CHECK (attempt_count >= 0),
            CONSTRAINT submissions_verdict_valid
                CHECK (verdict IS NULL OR verdict IN (
                    'AC', 'WA', 'CE', 'RE', 'TLE', 'MLE', 'OLE', 'SE'
                )),
            CONSTRAINT submissions_failed_test_valid
                CHECK (
                    CASE WHEN verdict IN ('WA', 'RE', 'TLE', 'MLE', 'OLE')
                        THEN failed_test_position IS NOT NULL AND failed_test_position > 0
                        ELSE failed_test_position IS NULL
                    END
                ),
            CONSTRAINT submissions_state_valid
                CHECK (
                    CASE status
                        WHEN 'QUEUED' THEN
                            worker_id IS NULL AND lease_expires_at IS NULL
                            AND verdict IS NULL AND finished_at IS NULL
                        WHEN 'JUDGING' THEN
                            attempt_count > 0
                            AND worker_id IS NOT NULL AND lease_expires_at IS NOT NULL
                            AND verdict IS NULL AND finished_at IS NULL
                        WHEN 'FINISHED' THEN
                            attempt_count > 0
                            AND worker_id IS NULL AND lease_expires_at IS NULL
                            AND verdict IS NOT NULL AND finished_at IS NOT NULL
                        ELSE FALSE
                    END
                )
        );
    `);
};

export const down = (pgm) => {
    pgm.sql(`DROP TABLE submissions;`);
};