import SubmissionEditor from "./SubmissionEditor.jsx";
import { useEffect, useState } from "react";
import api from "./services/api.js";

export default function ProblemDetails({ slug, onBack, user }) {
    const [detail, setDetail] = useState(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        async function loadProblem() {
            try {
                const { data } = await api.get(
                    `/problems/${encodeURIComponent(slug)}`,
                    { signal: controller.signal }
                );

                if (!controller.signal.aborted) {
                    setDetail(data);
                }
            } catch {
                if (!controller.signal.aborted) {
                    setError(true);
                }
            }
        }

        loadProblem();
        return () => controller.abort();
    }, [slug]);

    return (
        <main className="min-h-screen bg-gray-950 text-gray-100">
            <div className="mx-auto max-w-4xl px-5 py-12">
                <button
                    type="button"
                    onClick={onBack}
                    className="mb-6 font-medium text-emerald-400 hover:underline"
                >
                    ← Back to problems
                </button>

                {error && <p role="alert">Couldn’t load this problem.</p>}

                {!error && !detail && (
                    <p role="status" className="text-gray-400">Loading problem…</p>
                )}

                {detail && (
                    <article>
                        <h1 className="text-3xl font-bold">{detail.problem.title}</h1>
                        <p className="mt-2 text-sm text-gray-400">
                            {detail.problem.time_limit_ms} ms · {detail.problem.memory_limit_mb} MiB
                        </p>
                        <p className="mt-6 whitespace-pre-wrap leading-relaxed">
                            {detail.problem.statement_md.trim()}
                        </p>

                        <h2 className="mb-4 mt-8 text-xl font-semibold">Samples</h2>
                        {detail.samples.length === 0 && (
                            <p className="text-gray-400">This problem has no sample cases.</p>
                        )}

                        {detail.samples.map((sample) => (
                            <section
                                key={sample.position}
                                className="mb-4 rounded-lg border border-gray-800 bg-gray-900 p-4"
                            >
                                <h3 className="mb-3 font-semibold">Sample {sample.position}</h3>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="min-w-0">
                                        <p className="mb-1 text-sm text-gray-400">Input</p>
                                        <pre className="overflow-x-auto rounded bg-gray-950 p-3">{sample.input}</pre>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="mb-1 text-sm text-gray-400">Output</p>
                                        <pre className="overflow-x-auto rounded bg-gray-950 p-3">{sample.output}</pre>
                                    </div>
                                </div>
                            </section>
                        ))}
                        {user ? (
                            <SubmissionEditor slug={detail.problem.slug} />
                        ) : (
                            <p className="mt-8 text-gray-400">
                                Go back to the problem list to sign in and submit code.
                            </p>
                        )}
                    </article>
                )}
            </div>
        </main>
    );
}