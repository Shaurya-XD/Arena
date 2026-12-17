import { useState } from "react";
import api from "./services/api.js";

export default function LoginForm({ onLogin }) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const canSignIn = email.trim().length > 0 && password.length > 0 && !submitting;

    async function signIn() {
        if (!canSignIn) return;

        setError("");
        setSubmitting(true);

        try {
            const { data } = await api.post("/auth/login", {
                email: email.trim(),
                password
            });

            setPassword("");
            onLogin(data.user);
        } catch (requestError) {
            setError(
                requestError.response?.status === 401
                    ? "Invalid email or password."
                    : "Couldn’t sign in. Try again."
            );
        } finally {
            setSubmitting(false);
        }
    }

    function handleInputKeyDown(event) {
        if (event.key === "Enter") {
            event.preventDefault();
            signIn();
        }
    }

    return (
        <section
            aria-labelledby="login-heading"
            className="rounded-lg border border-gray-800 bg-gray-900 p-5"
        >
            <h2 id="login-heading" className="text-lg font-semibold">Sign in</h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1 text-sm">
                    Email
                    <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        onKeyDown={handleInputKeyDown}
                        className="rounded-md border border-gray-700 bg-gray-950 px-3 py-2"
                    />
                </label>

                <label className="grid gap-1 text-sm">
                    Password
                    <input
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        onKeyDown={handleInputKeyDown}
                        className="rounded-md border border-gray-700 bg-gray-950 px-3 py-2"
                    />
                </label>
            </div>

            {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}

            <button
                type="button"
                onClick={signIn}
                disabled={!canSignIn}
                className="mt-4 rounded-md bg-emerald-800 px-4 py-2 font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
                {submitting ? "Signing in…" : "Sign in"}
            </button>
        </section>
    );
}