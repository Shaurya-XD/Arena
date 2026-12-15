export const up = (pgm) => {
    pgm.sql(`
        CREATE INDEX submissions_queued_order_idx
            ON submissions (created_at, id)
            WHERE status = 'QUEUED';

        CREATE INDEX submissions_judging_lease_idx
            ON submissions (lease_expires_at, id)
            WHERE status = 'JUDGING';
    `);
};

export const down = (pgm) => {
    pgm.sql(`
        DROP INDEX submissions_judging_lease_idx;
        DROP INDEX submissions_queued_order_idx;
    `);
};