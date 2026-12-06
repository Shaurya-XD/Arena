import { Router } from "express";

import { SESSION_COOKIE_NAME } from "../config/session.js";
import { destroySession } from "../utils/sessions.js";

import {
    register,
    login
} from "../controllers/auth.controller.js";

import {
    registerSchema,
    loginSchema
} from "../validators/auth.validator.js";

import {
    validateBody
} from "../middleware/validate.middleware.js";

import {
    requireAuth,
    requireAdmin
} from "../middleware/auth.middleware.js";

const router = Router();

router.post(
    "/register",
    validateBody(registerSchema),
    register
);

router.post(
    "/login",
    validateBody(loginSchema),
    login
);

router.get("/me", requireAuth, (req, res) => {
    return res.status(200).json({
        user: req.user
    });
});

router.post("/logout", async (req, res) => {
    const { path, domain, httpOnly, secure, sameSite } = req.session.cookie;

    await destroySession(req);

    res.clearCookie(SESSION_COOKIE_NAME, {
        path,
        domain,
        httpOnly,
        secure,
        sameSite
    });

    return res.status(204).end();
});

// // Temporary authorization test endpoint
// router.get(
//     "/admin-check",
//     requireAuth,
//     requireAdmin,
//     (req, res) => {
//         return res.status(200).json({
//             message: "Administrator access granted"
//         });
//     }
// );

export default router;