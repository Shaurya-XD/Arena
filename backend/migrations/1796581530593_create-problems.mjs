export const up = (pgm) => {
    pgm.sql(`
        CREATE TABLE problems (
            id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            slug VARCHAR(100) NOT NULL UNIQUE,
            title TEXT NOT NULL,
            statement_md TEXT NOT NULL,
            time_limit_ms INTEGER NOT NULL,
            memory_limit_mb INTEGER NOT NULL,
            visibility TEXT NOT NULL DEFAULT 'draft',
            created_by INTEGER NOT NULL REFERENCES users(id),
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

            CONSTRAINT problems_slug_format
                CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
            CONSTRAINT problems_time_limit_positive
                CHECK (time_limit_ms > 0),
            CONSTRAINT problems_memory_limit_positive
                CHECK (memory_limit_mb > 0),
            CONSTRAINT problems_visibility_valid
                CHECK (visibility IN ('draft', 'published'))
        );
    `);
};

export const down = (pgm) => {
    pgm.sql(`
        DROP TABLE problems;
    `);
};