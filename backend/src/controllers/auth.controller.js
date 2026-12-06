import { randomBytes } from "node:crypto";
import pool from "../db/pool.js";
import {
    hashPassword,
    verifyPassword
} from "../utils/password.js";

import {
    regenerateSession,
    saveSession
} from "../utils/sessions.js";

const dummyPasswordHash = await hashPassword(
    randomBytes(32).toString("hex")
);

export const register = async (req, res) => {
    const { handle, email, password } = req.body;

    try {
        const passwordHash = await hashPassword(password);

        const result = await pool.query(
            `INSERT INTO users (handle, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, handle, email, role, created_at`,
            [handle, email, passwordHash]
        );

        const user = result.rows[0];

        return res.status(201).json({
            message: "Registration successful",
            user
        });

    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                message: "Email or handle already exists"
            });
        }

        throw error;
    }
};

export const login = async (req, res) => {
    const { email, password } = req.body;

    const result = await pool.query(
        `SELECT id, handle, email, password_hash, role, created_at
         FROM users
         WHERE email = $1`,
        [email]
    );

    const user = result.rows[0];

    const passwordHash = user
        ? user.password_hash
        : dummyPasswordHash;

    const isPasswordValid = await verifyPassword(
        passwordHash,
        password
    );

    if (!user || !isPasswordValid) {
        return res.status(401).json({
            message: "Invalid email or password"
        });
    }

    // Prevent session fixation
    await regenerateSession(req);

    // Associate the authenticated user with the session
    req.session.userId = user.id;

    // Persist the session in PostgreSQL
    await saveSession(req);

    return res.status(200).json({
        message: "Login successful",
        user: {
            id: user.id,
            handle: user.handle,
            email: user.email,
            role: user.role,
            created_at: user.created_at
        }
    });
};