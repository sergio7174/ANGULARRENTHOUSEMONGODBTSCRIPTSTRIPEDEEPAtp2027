// backend/routes/agentRoutes.ts
import { Router } from "express";
import {
  getAgentRunById,
  listAgentRuns,
  listPendingApprovals,
  resolveAgentApproval,
  startAgentRun,
} from "../controllers/agentController";

const router = Router();

router.post("/runs", startAgentRun);
router.get("/runs", listAgentRuns);
router.get("/runs/:runId", getAgentRunById);
router.get("/approvals/pending", listPendingApprovals);
router.post("/approvals/:approvalId/decision", resolveAgentApproval);

export default router;