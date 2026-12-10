export const getExecutionFailureVerdict = ({
    timedOut,
    outputLimitExceeded,
    oomKilled,
    exitCode
}) => {
    if (timedOut) return "TLE";
    if (outputLimitExceeded) return "OLE";
    if (oomKilled) return "MLE";

    return exitCode === 0 ? null : "RE";
};

export const getTestVerdict = (result, expectedOutput) => {
    const failureVerdict = getExecutionFailureVerdict(result);
    if (failureVerdict !== null) return failureVerdict;

    const actualTokens = result.stdout.match(/\S+/g) ?? [];
    const expectedTokens = expectedOutput.match(/\S+/g) ?? [];

    const matches = actualTokens.length === expectedTokens.length
        && actualTokens.every((token, index) => token === expectedTokens[index]);

    return matches ? "AC" : "WA";
};