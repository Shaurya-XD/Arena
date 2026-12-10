import { runDocker } from "./docker.mjs";
import { randomUUID } from "node:crypto";
import { lstat } from "node:fs/promises";

export class CompilationError extends Error {
    constructor(diagnostics, cause) {
        super("C++17 compilation failed", { cause });
        this.name = "CompilationError";
        this.diagnostics = diagnostics;
    }
}

export const compileCpp = async ({ sourcePath, artifactVolume }) => {
    const source = await lstat(sourcePath);

    if (!source.isFile()) {
        throw new Error("C++ source path must point to a regular file");
    }

    const { stdout } = await runDocker([
        "create", // creates a container without starting it
        "--network", "none", // disables external network connectivity for the container
        "--read-only", // compiler cannot create, modify or delete files on the root filesystem
        "--tmpfs", "/tmp:rw,nosuid,nodev,noexec,size=64m,mode=1777", // We create a temporary writable filesystem at /tmp so that GCC can generate intermediate compilation files
        "--env", "TMPDIR=/tmp", // Sets an environment variable inside the compilation container.
        "--ulimit", "fsize=16777216:16777216",
        "--cap-drop", "ALL", // remove all granted Linux capabilities from the container.
        "--security-opt", "no-new-privileges=true", // Prevents processes from gaining additional privileges through mechanisms such as setuid executables or file capabilities.
        "--cpus", "1", // cpu limit
        "--memory", "512m", // memory limit
        "--memory-swap", "512m", // disk space used as an extension of physical memory
        "--pids-limit", "32", // Restricts the number of tasks (processes and threads) that can exist inside the container
        "--mount", `type=bind,source=${sourcePath},target=/submission.cpp,readonly`, // creates a bind mount that makes a file from our host filesystem accessible inside the container
        "--mount", `type=volume,source=${artifactVolume},target=/artifacts`,
        "--log-driver", "none",
        "arena-cpp-compiler:dev", // Specifies which Docker image should be used to create the container
        "g++", "-std=c++17", "-O2", "-static", 
        "/submission.cpp", "-o", "/artifacts/solution" // specifies the compilation command that will execute when the container starts
    ]);

    const containerId = stdout.trim();

    try {
        await runDocker(["start", "--attach", containerId]);
    } catch (error) {
        if (error.code !== 1) {
            throw error;
        }

        const { stdout: stateJson } = await runDocker([
            "inspect", "--format", "{{json .State}}", containerId
        ]);

        const state = JSON.parse(stateJson);

        if (state.Status !== "exited" || state.ExitCode !== 1 || state.Error || state.OOMKilled) {
            throw error;
        }

        throw new CompilationError(error.stderr ?? "", error);
    } finally {
        await runDocker(["rm", "--force", containerId]);
    }
};

export const withCompiledCppArtifact = async (sourcePath, useArtifact) => {
    const artifactVolume = `arena-compile-${randomUUID()}`;
    await runDocker(["volume", "create", artifactVolume]);

    try {
        await runDocker([
            "run", "--rm", "--network", "none", "--user", "0:0",
            "--mount", `type=volume,source=${artifactVolume},target=/artifacts`,
            "arena-cpp-compiler:dev", "chown", "65534:65534", "/artifacts"
        ]);

        await compileCpp({ sourcePath, artifactVolume });
        return await useArtifact(artifactVolume);
    } finally {
        await runDocker(["volume", "rm", artifactVolume]);
    }
};