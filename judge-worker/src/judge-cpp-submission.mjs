import { CompilationError, withCompiledCppArtifact } from "./compile-cpp.mjs";
import { runCppTest } from "./run-cpp-test.mjs";
import { getTestVerdict } from "./verdict.mjs";

export const judgeCppSubmission = async ({
    sourcePath,
    testCases,
    timeLimitMs,
    memoryLimitMb,
    loadTestCase = (testCase) => testCase
}) => {
    if (testCases.length === 0) {
        throw new Error("At least one test case is required");
    }

    try {
        return await withCompiledCppArtifact(sourcePath, async (artifactVolume) => {
            const testResults = [];

            for (const caseDefinition of testCases) {
                const testCase = await loadTestCase(caseDefinition);
                const result = await runCppTest({
                    artifactVolume,
                    input: testCase.input,
                    timeLimitMs,
                    memoryLimitMb
                });

                const verdict = getTestVerdict(result, testCase.expectedOutput);
                testResults.push({ position: testCase.position, verdict });

                if (verdict !== "AC") {
                    return {
                        verdict,
                        failedTestPosition: testCase.position,
                        testResults
                    };
                }
            }

            return { verdict: "AC", failedTestPosition: null, testResults };
        });
    } catch (error) {
        if (error instanceof CompilationError) {
            return {
                verdict: "CE",
                failedTestPosition: null,
                compilerDiagnostics: error.diagnostics,
                testResults: []
            };
        }

        throw error;
    }
};