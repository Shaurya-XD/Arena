import { lstat, readFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";

const readRegularFile = async (filePath) => {
    const entry = await lstat(filePath);

    if (!entry.isFile()) {
        throw new Error("Test data must be stored in regular files");
    }

    return readFile(filePath, "utf8");
};

export const readJudgeTestCase = async ({ dataRoot, slug, testCase }) => {
    if (!dataRoot || !isAbsolute(dataRoot)) {
        throw new Error("PROBLEM_DATA_ROOT must be an absolute path");
    }

    const problemDir = join(dataRoot, slug);
    const directory = await lstat(problemDir);

    if (!directory.isDirectory()) {
        throw new Error("Problem test data must be stored in a directory");
    }

    const [input, expectedOutput] = await Promise.all([
        readRegularFile(join(problemDir, testCase.inputKey)),
        readRegularFile(join(problemDir, testCase.outputKey))
    ]);

    return { position: testCase.position, input, expectedOutput };
};