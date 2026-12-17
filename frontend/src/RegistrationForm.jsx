import { useState } from "react";
import api from "./services/api.js";

export default function RegisterForm({ onRegistered }) {
    const [handle, setHandle] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const canRegister = handle.trim().length >= 3
        && email.trim().length > 0
        && password.length >= 15
        && !submitting;

    async function register() {
        if (!canRegister) return;

        setError("");
        setSubmitting(true);

        try {
            await api.post("/auth/register", {
                handle: handle.trim(),
                email: email.trim(),
                password
            });

            onRegistered();
        } catch (requestError) {
            const response = requestError.response;

            setError(
                response?.data?.errors?.[0]?.message
                    ?? response?.data?.message
                    ?? "Couldn’t create your account. Try again."
            );
        } finally {
            setSubmitting(false);
        }
    }

    const inputClass = "rounded-md border border-gray-700 bg-gray-950 px-3 py-2";

    return (
        <section className="rounded-lg border border-gray-800 bg-gray-900 p-5">
            <h2 className="text-lg font-semibold">Create an account</h2>

            <div className="mt-4 grid gap-4">
                <label className="grid gap-1 text-sm">
                    Handle
                    <input
                        name="handle"
                        autoComplete="username"
                        value={handle}
                        onChange={(event) => setHandle(event.target.value)}
                        maxLength={30}
                        className={inputClass}
                    />
                </label>

                <label className="grid gap-1 text-sm">
                    Email
                    <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        maxLength={254}
                        className={inputClass}
                    />
                </label>

                <label className="grid gap-1 text-sm">
                    Password
                    <input
                        type="password"
                        name="password"
                        autoComplete="new-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        maxLength={128}
                        aria-describedby="register-password-hint"
                        className={inputClass}
                    />
                    <span id="register-password-hint" className="text-gray-400">
                        Use at least 15 characters.
                    </span>
                </label>
            </div>

            {error && <p role="alert" className="mt-3 text-red-300">{error}</p>}

            <button
                type="button"
                onClick={register}
                disabled={!canRegister}
                className="mt-4 rounded-md bg-emerald-800 px-4 py-2 font-medium hover:bg-emerald-700 disabled:opacity-50"
            >
                {submitting ? "Creating account…" : "Create account"}
            </button>
        </section>
    );
}