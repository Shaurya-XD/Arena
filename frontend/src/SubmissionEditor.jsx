import { useState } from "react";
import api from "./services/api.js";
import SubmissionStatus from "./SubmissionStatus.jsx";

export default function SubmissionEditor({ slug }) {
    const [sourceCode, setSourceCode] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [submission, setSubmission] = useState(null);

    const canSubmit = sourceCode.trim().length > 0 && !submitting;

    async function submitCode() {
        if (!canSubmit) return;

        setError("");
        setSubmitting(true);

        try {
            const { data } = await api.post("/submissions", {
                problem_slug: slug,
                language: "cpp17",
                source_code: sourceCode
            });

            setSubmission(data.submission);
        } catch (requestError) {
            setError(
                requestError.response?.status === 401
                    ? "Your session expired. Refresh and sign in again."
                    : requestError.response?.data?.errors?.[0]?.message
                    ?? "Couldn’t submit your code. Try again."
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <section className="mt-8 rounded-lg border border-gray-800 bg-gray-900 p-5">
            <h2 className="text-xl font-semibold">Submit a solution</h2>

            <label className="mt-4 grid gap-2 text-sm">
                C++17 source code
                <textarea
                    value={sourceCode}
                    onChange={(event) => setSourceCode(event.target.value)}
                    rows={12}
                    spellCheck={false}
                    className="w-full rounded-md border border-gray-700 bg-gray-950 p-3 font-mono"
                />
            </label>

            <button
                type="button"
                onClick={submitCode}
                disabled={!canSubmit}
                className="mt-4 rounded-md bg-emerald-800 px-4 py-2 font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
                {submitting ? "Submitting…" : "Submit code"}
            </button>

            {error && <p role="alert" className="mt-3 text-red-300">{error}</p>}

            {submission && (
                <SubmissionStatus key={submission.id} submission={submission} />
            )}
        </section>
    );
}