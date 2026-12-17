import { useEffect, useState } from "react";
import api from "./services/api.js";
import SubmissionStatus from "./SubmissionStatus.jsx";

export default function RecentSubmissions() {
    const [view, setView] = useState({ status: "loading", submissions: [] });
    const [requestVersion, setRequestVersion] = useState(0);
    const [openSubmissionId, setOpenSubmissionId] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        async function loadSubmissions() {
            try {
                const { data } = await api.get("/submissions", {
                    signal: controller.signal
                });

                if (!controller.signal.aborted) {
                    setView({ status: "ready", submissions: data.submissions });
                }
            } catch {
                if (!controller.signal.aborted) {
                    setView({ status: "error", submissions: [] });
                }
            }
        }

        loadSubmissions();
        return () => controller.abort();
    }, [requestVersion]);

    function refresh() {
        setView({ status: "loading", submissions: [] });
        setRequestVersion((version) => version + 1);
    }

    return (
        <section className="mt-10">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Recent submissions</h2>
                <button
                    type="button"
                    onClick={refresh}
                    disabled={view.status === "loading"}
                    className="rounded-md border border-gray-700 px-3 py-1.5 text-sm hover:bg-gray-800 disabled:opacity-50"
                >
                    Refresh
                </button>
            </div>

            {view.status === "loading" && (
                <p role="status" className="text-gray-400">Loading submissions…</p>
            )}
            {view.status === "error" && (
                <p role="alert" className="text-red-300">Couldn’t load submissions.</p>
            )}
            {view.status === "ready" && view.submissions.length === 0 && (
                <p className="text-gray-400">You haven’t submitted a solution yet.</p>
            )}
            {view.status === "ready" && view.submissions.length > 0 && (
                <ul className="divide-y divide-gray-800 rounded-lg border border-gray-800 bg-gray-900">
                    {view.submissions.map((submission) => {
                        const isOpen = openSubmissionId === submission.id;

                        return (
                            <li key={submission.id} className="px-5 py-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <p className="font-medium">{submission.problem_title}</p>
                                        <p className="text-sm text-gray-400">
                                            #{submission.id} ·{" "}
                                            <time dateTime={submission.created_at}>
                                                {new Date(submission.created_at).toLocaleString()}
                                            </time>
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3">
                                        <p className="text-sm font-medium">
                                            {submission.status}
                                            {submission.verdict && ` · ${submission.verdict}`}
                                        </p>
                                        <button
                                            type="button"
                                            aria-expanded={isOpen}
                                            onClick={() => setOpenSubmissionId(isOpen ? null : submission.id)}
                                            className="rounded-md border border-gray-700 px-3 py-1.5 text-sm hover:bg-gray-800"
                                        >
                                            {isOpen ? "Hide result" : "View result"}
                                        </button>
                                    </div>
                                </div>

                                {isOpen && <SubmissionStatus submission={submission} />}
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}