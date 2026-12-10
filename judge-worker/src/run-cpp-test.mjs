import { runDocker } from "./docker.mjs";

export const runCppTest = async ({ artifactVolume, input, timeLimitMs = 10_000, memoryLimitMb = 256 }) => {
    if (!Number.isSafeInteger(memoryLimitMb) || memoryLimitMb < 6) {
        throw new RangeError("memoryLimitMb must be an integer of at least 6 MiB");
    }

    const memoryLimit = `${memoryLimitMb}m`;

    const { stdout } = await runDocker([
        "create",
        "--interactive", // Keeps the container’s stdin open so the judge can attach and send test input when it starts.
        "--network", "none",
        "--read-only", // Makes the container’s root filesystem read-only.
        "--user", "65534:65534",
        "--cap-drop", "ALL",
        "--security-opt", "no-new-privileges=true",
        "--cpus", "1",
        "--memory", memoryLimit,
        "--memory-swap", memoryLimit,
        "--pids-limit", "32",
        "--mount", `type=volume,source=${artifactVolume},target=/artifacts,readonly`,
        "--log-driver", "none", // to disabel docker storage of log file on disk
        "debian:bookworm-slim",
        "/artifacts/solution"
    ]);

    const containerId = stdout.trim();

    try {
        let output;
        let startError;
        const deadline = AbortSignal.timeout(timeLimitMs);

        try {
            output = await runDocker(
                ["start", "--attach", "--interactive", containerId],
                { input, signal: deadline }
            );
        } catch (error) {
            const timedOut = deadline.aborted && error.code === "ABORT_ERR";
            const outputLimitExceeded = error.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER";

            if (timedOut || outputLimitExceeded) {
                return {
                    timedOut,
                    outputLimitExceeded,
                    exitCode: null,
                    oomKilled: null,
                    stdout: error.stdout ?? "",
                    stderr: error.stderr ?? ""
                };
            }

            if (!Number.isInteger(error.code)) {
                throw error;
            }

            startError = error;
            output = { stdout: error.stdout, stderr: error.stderr };
        }

        const { stdout: stateJson } = await runDocker([ // docker inspect returns detailed metadata about a Docker object, such as a container.
            "inspect", "--format", "{{json .State}}", containerId
        ]);

        const state = JSON.parse(stateJson);

        if (state.Status !== "exited" || state.Error ||
            (startError && startError.code !== state.ExitCode)) {
            throw startError ?? new Error("Docker did not report a completed test run");
        }

        return {
            exitCode: state.ExitCode,
            oomKilled: state.OOMKilled,
            stdout: output.stdout,
            stderr: output.stderr,
            timedOut: false,
            outputLimitExceeded: false,
        };
    } finally {
        await runDocker(["rm", "--force", containerId]);
    }
};