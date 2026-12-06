import pool from "../db/pool.js";

export const requireAuth = async (req, res, next) => {
    const userId = req.session?.userId;

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(401).json({
            message: "Authentication required"
        });
    }

    const result = await pool.query(
        `SELECT id, handle, email, role, created_at
         FROM users
         WHERE id = $1`,
        [userId]
    );

    const user = result.rows[0];

    if (!user) {
        return res.status(401).json({
            message: "Authentication required"
        });
    }

    req.user = user;

    next();
};

export const requireAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            message: "Authentication required"
        });
    }

    if (req.user.role !== "admin") {
        return res.status(403).json({
            message: "Administrator access required"
        });
    }

    next();
};