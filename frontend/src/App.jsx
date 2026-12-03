import { useState } from "react";
import api from "./services/api.js";

function App() {
    const [status, setStatus] = useState("Not tested");
    const [loading, setLoading] = useState(false);

    const checkConnection = async () => {
        setLoading(true);

        try {
            const response = await api.get("/health/db");

            if (response.data.database === "connected") {
                setStatus("Connected");
            } else {
                setStatus("Disconnected");
            }
        } catch (error) {
            console.error("Connection failed:", error.message);
            setStatus("Disconnected");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-950 text-white">

            <h1 className="text-5xl font-bold text-emerald-400">
                Arena
            </h1>

            <p className="mt-4 text-lg text-gray-400">
                Online Judge & Code Execution Platform
            </p>

            <div className="mt-8 rounded-xl bg-gray-900 p-6 w-80">

                <h2 className="text-xl font-semibold mb-4">
                    System Health
                </h2>

                <p className="text-gray-300">
                    Frontend: Running
                </p>

                <p className="mt-2 text-gray-300">
                    Backend & Database:{" "}
                    <span className={
                        status === "Connected"
                            ? "text-emerald-400"
                            : status === "Disconnected"
                                ? "text-red-400"
                                : "text-gray-400"
                    }>
                        {status}
                    </span>
                </p>

                <button
                    onClick={checkConnection}
                    disabled={loading}
                    className="mt-6 w-full rounded-lg bg-emerald-600 px-4 py-2 font-medium hover:bg-emerald-700 disabled:opacity-50"
                >
                    {loading ? "Checking..." : "Test Connection"}
                </button>

            </div>
        </div>
    );
}

export default App;