export const up = (pgm) => {
    pgm.sql(`
        CREATE TABLE session (
            sid VARCHAR PRIMARY KEY,
            sess JSON NOT NULL,
            expire TIMESTAMP(6) NOT NULL
        );

        CREATE INDEX idx_session_expire
        ON session (expire);
    `);
};

export const down = (pgm) => {
    pgm.sql(`
        DROP TABLE session;
    `);
};