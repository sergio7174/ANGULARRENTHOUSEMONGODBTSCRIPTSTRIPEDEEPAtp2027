"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// backend/routes/agentRoutes.ts
const express_1 = require("express");
const agentController_1 = require("../controllers/agentController");
const router = (0, express_1.Router)();
router.post("/runs", agentController_1.startAgentRun);
router.get("/runs", agentController_1.listAgentRuns);
router.get("/runs/:runId", agentController_1.getAgentRunById);
router.get("/approvals/pending", agentController_1.listPendingApprovals);
router.post("/approvals/:approvalId/decision", agentController_1.resolveAgentApproval);
exports.default = router;
