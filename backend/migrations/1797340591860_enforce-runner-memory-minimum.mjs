export const up = (pgm) => {
    pgm.sql(`
        ALTER TABLE problems
            DROP CONSTRAINT problems_memory_limit_positive,
            ADD CONSTRAINT problems_memory_limit_supported
                CHECK (memory_limit_mb >= 6);
    `);
};

export const down = (pgm) => {
    pgm.sql(`
        ALTER TABLE problems
            DROP CONSTRAINT problems_memory_limit_supported,
            ADD CONSTRAINT problems_memory_limit_positive
                CHECK (memory_limit_mb > 0);
    `);
};