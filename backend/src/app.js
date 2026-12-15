import "dotenv/config";
import express from "express";
import cors from "cors";
import pool from "./db/pool.js";

import authRoutes from "./routes/auth.routes.js";
import problemsRoutes from "./routes/problems.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { sessionMiddleware } from "./config/session.js";
import submissionsRoutes from "./routes/submissions.routes.js";

const app = express();

// Global middleware
app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
}));

app.use(express.json({ limit: "256kb" }));

// Root route
app.get("/", (req, res) => {
    res.json({
        message: "Welcome to Arena API"
    });
});

// API health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        service: "arena-api"
    });
});

// Database health check
app.get("/api/health/db", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        res.status(200).json({
            status: "ok",
            database: "connected"
        });

    } catch (error) {
        console.error(
            "Database health check failed:",
            error.message
        );

        res.status(503).json({
            status: "error",
            database: "disconnected"
        });
    }
});

app.use(sessionMiddleware);

app.use("/api/submissions", submissionsRoutes);

// Application routes
app.use("/api/auth", authRoutes);
app.use("/api/problems", problemsRoutes);

// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        message: "Route not found"
    });
});

// Global error handler
app.use(errorHandler);

export default app;