import { chmod, mkdtempDisposable, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { judgeCppSubmission } from "./judge-cpp-submission.mjs";
import { loadJudgeProblem } from "./load-judge-problem.mjs";
import { readJudgeTestCase } from "./read-judge-test-case.mjs";

export const judgeClaimedSubmission = async (db, claim, dataRoot) => {
    const problem = await loadJudgeProblem(db, claim.problem_id);
    const workspace = await mkdtempDisposable(join(tmpdir(), "arena-source-"));

    try {
        const sourcePath = join(workspace.path, "submission.cpp");
        await writeFile(sourcePath, claim.source_code, {
            encoding: "utf8",
            flag: "wx",
            mode: 0o600
        });
        await chmod(sourcePath, 0o644);

        return await judgeCppSubmission({
            sourcePath,
            testCases: problem.testCases,
            timeLimitMs: problem.timeLimitMs,
            memoryLimitMb: problem.memoryLimitMb,
            loadTestCase: (testCase) => readJudgeTestCase({
                dataRoot,
                slug: problem.slug,
                testCase
            })
        });
    } finally {
        await workspace.remove();
    }
};