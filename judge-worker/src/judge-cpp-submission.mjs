import { CompilationError, withCompiledCppArtifact } from "./compile-cpp.mjs";
import { runCppTest } from "./run-cpp-test.mjs";
import { getTestVerdict } from "./verdict.mjs";

export const judgeCppSubmission = async ({
    sourcePath,
    testCases,
    timeLimitMs,
    memoryLimitMb
}) => {
    if (testCases.length === 0) {
        throw new Error("At least one test case is required");
    }

    try {
        return await withCompiledCppArtifact(sourcePath, async (artifactVolume) => {
            for (const testCase of testCases) {
                const result = await runCppTest({
                    artifactVolume,
                    input: testCase.input,
                    timeLimitMs,
                    memoryLimitMb
                });

                const verdict = getTestVerdict(result, testCase.expectedOutput);

                if (verdict !== "AC") {
                    return { verdict, failedTestPosition: testCase.position };
                }
            }

            return { verdict: "AC", failedTestPosition: null };
        });
        
    } catch (error) {
        if (error instanceof CompilationError) {
            return {
                verdict: "CE",
                failedTestPosition: null,
                compilerDiagnostics: error.diagnostics
            };
        }

        throw error;
    }

};