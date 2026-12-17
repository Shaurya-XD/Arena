import { useEffect, useState } from "react";
import api from "./services/api.js";
import ProblemDetails from "./ProblemDetails.jsx";
import LoginForm from "./LoginForm.jsx";
import RecentSubmissions from "./RecentSubmissions.jsx";
import RegisterForm from "./RegistrationForm.jsx";

function App() {
    const [view, setView] = useState({ status: "loading", problems: [] });
    const [sessionStatus, setSessionStatus] = useState("checking");
    const [requestVersion, setRequestVersion] = useState(0);
    const [selectedSlug, setSelectedSlug] = useState(null);
    const [user, setUser] = useState(null);
    const [logoutStatus, setLogoutStatus] = useState("idle");
    const [authMode, setAuthMode] = useState("login");

    useEffect(() => {
        const controller = new AbortController();

        const loadProblems = async () => {
            try {
                const { data } = await api.get("/problems", {
                    signal: controller.signal
                });

                if (!controller.signal.aborted) {
                    setView({ status: "ready", problems: data.problems });
                }
            } catch {
                if (!controller.signal.aborted) {
                    setView({ status: "error", problems: [] });
                }
            }
        }

        loadProblems();

        return () => controller.abort();
    }, [requestVersion]);

    useEffect(() => {
        const controller = new AbortController();

        async function restoreSession() {
            try {
                const { data } = await api.get("/auth/me", {
                    signal: controller.signal
                });

                if (controller.signal.aborted) return;

                setUser(data.user);
                setSessionStatus("ready");
            } catch (error) {
                if (controller.signal.aborted) return;

                if (error.response?.status === 401) {
                    setUser(null);
                    setSessionStatus("ready");
                    return;
                }

                setSessionStatus("error");
            }
        }

        restoreSession();

        return () => controller.abort();
    }, []);

    const retry = () => {
        setView({ status: "loading", problems: [] });
        setRequestVersion((version) => version + 1);
    };

    if (selectedSlug !== null) {
        return (
            <ProblemDetails
                key={selectedSlug}
                slug={selectedSlug}
                user={user}
                onBack={() => setSelectedSlug(null)}
            />
        );
    }

    async function logout() {
        if (logoutStatus === "pending") return;

        setLogoutStatus("pending");

        try {
            await api.post("/auth/logout");
            setUser(null);
            setLogoutStatus("idle");
        } catch {
            setLogoutStatus("error");
        }
    }

    return (
        <main className="min-h-screen bg-gray-950 text-gray-100">
            <div className="mx-auto max-w-4xl px-5 py-12">
                <header className="mb-8">
                    <p className="mb-2 text-sm font-semibold text-emerald-400">
                        Arena
                    </p>
                    <h1 className="text-3xl font-bold tracking-tight">Problems</h1>
                </header>

                <div className="mb-8">
                    {sessionStatus === "checking" && (
                        <p role="status" className="text-sm text-gray-400">
                            Checking your session…
                        </p>
                    )}

                    {sessionStatus === "error" && (
                        <p role="alert" className="text-sm text-red-300">
                            Couldn’t check your session. Refresh to try again.
                        </p>
                    )}

                    {sessionStatus === "ready" && (
                        user ? (
                            <div className="flex flex-wrap items-center gap-3">
                                <p role="status" className="text-sm text-emerald-300">
                                    Signed in as {user.handle}
                                </p>

                                <button
                                    type="button"
                                    onClick={logout}
                                    disabled={logoutStatus === "pending"}
                                    className="rounded-md border border-gray-700 px-3 py-1.5 text-sm font-medium hover:bg-gray-800 disabled:opacity-50"
                                >
                                    {logoutStatus === "pending" ? "Signing out…" : "Sign out"}
                                </button>

                                {logoutStatus === "error" && (
                                    <p role="alert" className="text-sm text-red-300">
                                        Couldn’t sign out. Try again.
                                    </p>
                                )}
                            </div>
                        ) : (
                            <>
                                {authMode === "register" ? (
                                    <RegisterForm onRegistered={() => setAuthMode("registered")} />
                                ) : (
                                    <>
                                        {authMode === "registered" && (
                                            <p role="status" className="mb-3 text-sm text-emerald-300">
                                                Account created. Sign in to continue.
                                            </p>
                                        )}
                                        <LoginForm onLogin={(signedInUser) => {
                                            setUser(signedInUser);
                                            setAuthMode("login");
                                        }} />
                                    </>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setAuthMode(authMode === "register" ? "login" : "register")}
                                    className="mt-3 text-sm font-medium text-emerald-400 hover:underline"
                                >
                                    {authMode === "register" ? "Back to sign in" : "Create an account"}
                                </button>
                            </>
                        )
                    )}
                </div>

                {view.status === "loading" && (
                    <p role="status" className="text-gray-400">Loading problems…</p>
                )}

                {view.status === "error" && (
                    <div className="rounded-lg border border-gray-800 bg-gray-900 p-5">
                        <p role="alert">Couldn’t load problems.</p>
                        <button
                            type="button"
                            onClick={retry}
                            className="mt-3 rounded-md bg-emerald-800 px-4 py-2 font-medium text-white hover:bg-emerald-700"
                        >
                            Try again
                        </button>
                    </div>
                )}

                {view.status === "ready" && (
                    view.problems.length === 0
                        ? <p className="text-gray-400">No published problems yet.</p>
                        : <ul className="divide-y divide-gray-800 rounded-lg border border-gray-800 bg-gray-900">
                            {view.problems.map((problem) => (
                                <li key={problem.slug}>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedSlug(problem.slug)}
                                        className="w-full px-5 py-4 text-left font-medium hover:bg-gray-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
                                    >
                                        {problem.title}
                                    </button>
                                </li>
                            ))}
                        </ul>
                )}
            </div>
            {user && <RecentSubmissions key={user.id} />}
        </main>
    );
}

export default App;