// pgm.sql()	Registers SQL statements for execution by the migration runner
// up()	Applies the database changes
export const up = (pgm) => {
    pgm.sql(`
        CREATE TABLE users (
            id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

            handle VARCHAR(30) NOT NULL UNIQUE
                CHECK (handle ~ '^[a-z0-9_]{3,30}$'),

            email VARCHAR(254) NOT NULL UNIQUE
                CHECK (email = LOWER(TRIM(email))),

            password_hash TEXT NOT NULL,

            role VARCHAR(10) NOT NULL DEFAULT 'user'
                CHECK (role IN ('user', 'admin')),

            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
    `);
};

// down()	Reverses the database changes
export const down = (pgm) => {
    pgm.sql(`
        DROP TABLE users;
    `);
};