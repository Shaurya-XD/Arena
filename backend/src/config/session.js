import "dotenv/config";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pool from "../db/pool.js";

const PgSessionStore = connectPgSimple(session);

const SESSION_SECRET = process.env.SESSION_SECRET;

if (!SESSION_SECRET || SESSION_SECRET.length < 64) {
    throw new Error("A valid SESSION_SECRET is required");
}

export const SESSION_COOKIE_NAME = "arena.sid";

export const sessionMiddleware = session({
    name: SESSION_COOKIE_NAME,

    store: new PgSessionStore({
        pool,
        tableName: "session",
        createTableIfMissing: false
    }),

    secret: SESSION_SECRET,

    resave: false,
    saveUninitialized: false,
    rolling: true,

    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 7 * 24 * 60 * 60 * 1000,
        path: "/"
    }
});