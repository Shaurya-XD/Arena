export const up = (pgm) => {
    pgm.sql(`
        CREATE TABLE test_cases (
            id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            problem_id INTEGER NOT NULL REFERENCES problems(id),
            position INTEGER NOT NULL,
            is_sample BOOLEAN NOT NULL DEFAULT FALSE,
            input_key VARCHAR(100) NOT NULL,
            output_key VARCHAR(100) NOT NULL,

            CONSTRAINT test_cases_position_positive
                CHECK (position > 0),
            CONSTRAINT test_cases_problem_position_unique
                UNIQUE (problem_id, position),
            CONSTRAINT test_cases_input_key_format
                CHECK (input_key ~ '^[a-z0-9][a-z0-9_-]*[.]in$'),
            CONSTRAINT test_cases_output_key_format
                CHECK (output_key ~ '^[a-z0-9][a-z0-9_-]*[.]out$')
        );
    `);
};

export const down = (pgm) => {
    pgm.sql(`
        DROP TABLE test_cases;
    `);
};