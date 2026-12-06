import { Router } from "express";
import { listProblems, getProblemBySlug, createProblem, createTestCase, publishProblem } from "../controllers/problems.controller.js";
import { requireAuth, requireAdmin } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { createProblemSchema, createTestCaseSchema } from "../validators/problems.validator.js";

const router = Router();

router.get("/", listProblems);
router.get("/:slug", getProblemBySlug);

router.post(
    "/",
    requireAuth,
    requireAdmin,
    validateBody(createProblemSchema),
    createProblem
);

router.post(
    "/:slug/test-cases",
    requireAuth,
    requireAdmin,
    validateBody(createTestCaseSchema),
    createTestCase
);

router.post(
    "/:slug/publish", 
    requireAuth, 
    requireAdmin, 
    publishProblem
);

export default router;