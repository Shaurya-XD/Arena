export const up = (pgm) => {
    pgm.sql(`
        CREATE TABLE submission_results (
            submission_id INTEGER NOT NULL REFERENCES submissions(id),
            attempt_count INTEGER NOT NULL,
            test_position INTEGER NOT NULL,
            verdict TEXT NOT NULL,

            PRIMARY KEY (submission_id, attempt_count, test_position),

            CONSTRAINT submission_results_attempt_positive
                CHECK (attempt_count > 0),
            CONSTRAINT submission_results_position_positive
                CHECK (test_position > 0),
            CONSTRAINT submission_results_verdict_valid
                CHECK (verdict IN ('AC', 'WA', 'RE', 'TLE', 'MLE', 'OLE'))
        );
    `);
};

export const down = (pgm) => {
    pgm.sql(`DROP TABLE submission_results;`);
};