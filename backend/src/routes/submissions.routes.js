import { Router } from "express";
import { createSubmission, getSubmission, listMySubmissions } from "../controllers/submissions.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { validateBody } from "../middleware/validate.middleware.js";
import { createSubmissionSchema } from "../validators/submissions.validator.js";

const router = Router();

router.post("/", requireAuth, validateBody(createSubmissionSchema), createSubmission);
router.get("/:id", requireAuth, getSubmission);
router.get("/", requireAuth, listMySubmissions);

export default router;