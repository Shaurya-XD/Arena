import { randomUUID } from "node:crypto";
import { isAbsolute } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import pool from "../../backend/src/db/pool.js";
import { processNextSubmission } from "./process-next-submission.mjs";
import { recoverExpiredSubmissions } from "./submission-queue.mjs";

const POLL_INTERVAL_MS = 1000;
const workerId = randomUUID();
const shutdown = new AbortController();
const stop = () => shutdown.abort();

process.once("SIGINT", stop);
process.once("SIGTERM", stop);

try {
    const dataRoot = process.env.PROBLEM_DATA_ROOT;
    if (!dataRoot || !isAbsolute(dataRoot)) {
        throw new Error("PROBLEM_DATA_ROOT must be an absolute path");
    }

    console.log(`Arena worker ${workerId} started`);

    while (!shutdown.signal.aborted) {
        try {
            const recovered = await recoverExpiredSubmissions(pool);
            if (recovered.length > 0) {
                console.log(`Recovered ${recovered.length} expired submission(s)`);
            }

            if (shutdown.signal.aborted) break;

            const finished = await processNextSubmission(pool, workerId, dataRoot);
            if (finished) {
                console.log(`Submission ${finished.id}: ${finished.verdict}`);
                continue;
            }
        } catch (error) {
            console.error("Worker iteration failed", {
                code: error.code ?? error.name
            });
        }

        await delay(POLL_INTERVAL_MS, undefined, { signal: shutdown.signal });
    }
} catch (error) {
    if (!shutdown.signal.aborted || error.code !== "ABORT_ERR") {
        throw error;
    }
} finally {
    process.off("SIGINT", stop);
    process.off("SIGTERM", stop);
    await pool.end();
    console.log("Arena worker stopped");
}