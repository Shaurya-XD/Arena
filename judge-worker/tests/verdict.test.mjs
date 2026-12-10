import assert from "node:assert/strict";
import { test } from "node:test";
import { getExecutionFailureVerdict, getTestVerdict } from "../src/verdict.mjs";

const cleanRun = {
    timedOut: false,
    outputLimitExceeded: false,
    oomKilled: false,
    exitCode: 0
};

test("maps a watchdog timeout to TLE", () => {
    const result = { ...cleanRun, timedOut: true, exitCode: null, oomKilled: null };
    assert.equal(getExecutionFailureVerdict(result), "TLE");
});

test("maps an output overflow to OLE", () => {
    const result = { ...cleanRun, outputLimitExceeded: true, exitCode: null, oomKilled: null };
    assert.equal(getExecutionFailureVerdict(result), "OLE");
});

test("maps a confirmed out-of-memory kill to MLE", () => {
    const result = { ...cleanRun, exitCode: 137, oomKilled: true };
    assert.equal(getExecutionFailureVerdict(result), "MLE");
});

test("maps exit 137 without a limit signal to RE", () => {
    const result = { ...cleanRun, exitCode: 137 };
    assert.equal(getExecutionFailureVerdict(result), "RE");
});

test("lets a clean exit proceed to output comparison", () => {
    assert.equal(getExecutionFailureVerdict(cleanRun), null);
});



test("accepts matching tokens with different whitespace", () => {
    assert.equal(getTestVerdict({ ...cleanRun, stdout: " 3\t5\r\n" }, "3 5\n"), "AC");
});

test("rejects tokens in the wrong order", () => {
    assert.equal(getTestVerdict({ ...cleanRun, stdout: "5 3\n" }, "3 5\n"), "WA");
});

test("rejects extra or missing tokens", () => {
    assert.equal(getTestVerdict({ ...cleanRun, stdout: "3 5 7\n" }, "3 5\n"), "WA");
    assert.equal(getTestVerdict({ ...cleanRun, stdout: "3\n" }, "3 5\n"), "WA");
});

test("accepts whitespace-only output when no tokens are expected", () => {
    assert.equal(getTestVerdict({ ...cleanRun, stdout: "\n\t" }, ""), "AC");
});

test("keeps the timeout verdict even when the output matches", () => {
    const result = { ...cleanRun, stdout: "8\n", timedOut: true, exitCode: null };
    assert.equal(getTestVerdict(result, "8\n"), "TLE");
});