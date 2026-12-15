import { setTimeout as delay } from "node:timers/promises";

import { judgeClaimedSubmission } from "./judge-claimed-submission.mjs";
import {
    LEASE_DURATION_MS,
    claimNextSubmission,
    completeSubmission,
    renewSubmissionLease
} from "./submission-queue.mjs";

const maintainLease = async (db, claim, signal) => {
    try {
        while (!signal.aborted) {
            await delay(LEASE_DURATION_MS / 3, undefined, { signal });

            const renewed = await renewSubmissionLease(db, claim);
            if (!renewed) return false;
        }

        return true;
    } catch (error) {
        if (signal.aborted && error.code === "ABORT_ERR") return true;
        throw error;
    }
};

export const processNextSubmission = async (db, workerId, dataRoot) => {
    const claim = await claimNextSubmission(db, workerId);
    if (!claim) return null;

    const stopHeartbeat = new AbortController();
    const heartbeat = maintainLease(db, claim, stopHeartbeat.signal).then(
        (ownsLease) => ({ ownsLease }),
        (error) => ({ error })
    );

    let judgment;
    let heartbeatResult;

    try {
        judgment = await judgeClaimedSubmission(db, claim, dataRoot);
    } finally {
        stopHeartbeat.abort();
        heartbeatResult = await heartbeat;
    }

    if (heartbeatResult.error) {
        throw new Error(`Could not renew lease for submission ${claim.id}`, {
            cause: heartbeatResult.error
        });
    }

    const completed = heartbeatResult.ownsLease
        ? await completeSubmission(db, claim, judgment)
        : null;

    if (!completed) {
        throw new Error(`Lost lease for submission ${claim.id}`);
    }

    return completed;
};