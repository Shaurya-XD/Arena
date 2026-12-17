import { useEffect, useState } from "react";
import api from "./services/api.js";

export default function SubmissionStatus({ submission }) {
    const { id } = submission;
    const [current, setCurrent] = useState(submission);
    const [error, setError] = useState("");
    const [requestVersion, setRequestVersion] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        let timerId;

        async function poll() {
            try {
                const { data } = await api.get(`/submissions/${id}`, {
                    signal: controller.signal
                });

                if (controller.signal.aborted) return;

                const updated = data.submission;
                setCurrent(updated);

                if (updated.status !== "FINISHED") {
                    timerId = setTimeout(poll, 1000);
                }
            } catch (requestError) {
                if (controller.signal.aborted) return;

                setError(
                    requestError.response?.status === 401
                        ? "Your session expired. Refresh and sign in again."
                        : "Couldn’t load the submission status."
                );
            }
        }

        poll();

        return () => {
            clearTimeout(timerId);
            controller.abort();
        };
    }, [id, requestVersion]);

    function retry() {
        setError("");
        setRequestVersion((version) => version + 1);
    }

    return (
        <div className="mt-4 rounded-md border border-gray-800 bg-gray-950 p-4">
            <p role="status" className="font-medium">
                Submission #{id} · {current.status}
                {current.status === "FINISHED" && ` · ${current.verdict}`}
                {typeof current.failed_test_position === "number"
                    && ` · Failed test ${current.failed_test_position}`}
            </p>

            {error && (
                <div className="mt-2">
                    <p role="alert" className="text-sm text-red-300">{error}</p>
                    <button
                        type="button"
                        onClick={retry}
                        className="mt-2 text-sm font-medium text-emerald-400 hover:underline"
                    >
                        Retry status check
                    </button>
                </div>
            )}
        </div>
    );
}