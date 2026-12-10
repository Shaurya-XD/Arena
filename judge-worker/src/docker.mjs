import { execFile } from "node:child_process"; // to execute the docker executable 
import { promisify } from "node:util"; // to convert execFile from a callback-based asynchronous function into a Promise-based asynchronous function

const execFileAsync = promisify(execFile);

export const runDocker = (args, { input, signal } = {}) => {
    const command = execFileAsync("docker", args, {
        encoding: "utf8",
        signal,
        timeout: signal ? 0 : 10_000,
        maxBuffer: 256 * 1024,
        windowsHide: true
    });

    if (input !== undefined) {
        command.child.stdin.once("error", (error) => {
            if (error.code !== "EPIPE") { // broken pipe, when we attempt to write data to a process whose input stream has already been closed.
                command.child.kill();
            }
        });

        command.child.stdin.end(input);
    }

    return command;
};