"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveAgentApproval = exports.listPendingApprovals = exports.getAgentRunById = exports.listAgentRuns = exports.startAgentRun = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const crypto_1 = require("crypto");
const houses_1 = __importDefault(require("../models/houses"));
const booking_1 = __importDefault(require("../models/booking"));
const user_1 = __importDefault(require("../models/user"));
const AgentStepSchema = new mongoose_1.Schema({
    stepIndex: { type: Number, required: true },
    nodeOrAgent: { type: String, required: true },
    toolName: { type: String, default: null },
    summary: { type: String, required: true },
    timestamp: { type: Date, default: () => new Date() },
}, { _id: false });
const AgentRunSchema = new mongoose_1.Schema({
    threadId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    status: {
        type: String,
        enum: ["running", "awaiting_approval", "completed", "failed", "rejected"],
        default: "running",
    },
    prompt: { type: String, required: true },
    steps: { type: [AgentStepSchema], default: [] },
    pendingApprovalId: { type: mongoose_1.Schema.Types.ObjectId, default: null },
    output: { type: mongoose_1.Schema.Types.Mixed, default: null },
    error: { type: String, default: null },
}, { timestamps: true });
const AgentApprovalSchema = new mongoose_1.Schema({
    runId: { type: mongoose_1.Schema.Types.ObjectId, ref: "AgentRun", required: true, index: true },
    threadId: { type: String, required: true },
    userId: { type: String, required: true, index: true },
    toolName: { type: String, required: true },
    actionSummary: { type: String, required: true },
    proposedPayload: { type: mongoose_1.Schema.Types.Mixed, default: {} },
    status: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending",
    },
    decisionNote: { type: String, default: null },
    decidedAt: { type: Date, default: null },
}, { timestamps: true });
const AgentRunModel = mongoose_1.default.models.AgentRun || mongoose_1.default.model("AgentRun", AgentRunSchema);
const AgentApprovalModel = mongoose_1.default.models.AgentApproval ||
    mongoose_1.default.model("AgentApproval", AgentApprovalSchema);
// ---------------------------------------------------------------------------
// Ported Python Agent Helpers (from main.py & nest_client.py)
// ---------------------------------------------------------------------------
function extractUserId(req) {
    const reqAny = req;
    const candidate = reqAny.user?.id ??
        reqAny.user?.sub ??
        reqAny.user?.userId ??
        req.header("x-user-id") ??
        req.body?.userId;
    if (typeof candidate === "string" && candidate.trim()) {
        return candidate.trim();
    }
    return null;
}
function readSingleParam(value) {
    if (Array.isArray(value)) {
        return value[0] ?? "";
    }
    return value ?? "";
}
function firstNonEmpty(...values) {
    for (const v of values) {
        if (v !== undefined && v !== null) {
            const s = String(v).trim();
            if (s !== "")
                return s;
        }
    }
    return null;
}
function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function parseObjectIdOrNull(value) {
    if (!value)
        return null;
    const trimmed = value.trim();
    if (!mongoose_1.Types.ObjectId.isValid(trimmed))
        return null;
    return new mongoose_1.Types.ObjectId(trimmed);
}
function parseIsoDateOrDefault(value, fallback) {
    if (!value)
        return fallback;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}
function extractRole(context) {
    const raw = String(context.role ?? "tenant").trim().toLowerCase();
    return raw === "owner" ? "owner" : "tenant";
}
function extractHouseCode(context, prompt) {
    const fromCtx = firstNonEmpty(context.houseCode, context.house_code);
    if (fromCtx)
        return fromCtx;
    const match = prompt.match(/\b(?:house\s*(?:with\s*)?code|code)\s*[:#-]?\s*([A-Za-z0-9_-]+)/i);
    return match ? match[1].trim() : "";
}
async function findAvailableHouseByCode(houseCode) {
    const cleaned = houseCode.trim();
    const doc = await houses_1.default.findOne({
        houseCode: { $regex: new RegExp(`^${escapeRegExp(cleaned)}$`, "i") },
        booked: { $ne: true },
    })
        .lean()
        .exec();
    if (!doc) {
        throw new Error(`No available house was found with house code '${cleaned}'.`);
    }
    return { ...doc, _id: String(doc._id) };
}
async function findHouseByCodeForOwner(houseCode, ownerId) {
    const cleanedCode = houseCode.trim();
    const cleanedOwner = ownerId.trim();
    const ownerFilter = mongoose_1.Types.ObjectId.isValid(cleanedOwner)
        ? { $in: [cleanedOwner, new mongoose_1.Types.ObjectId(cleanedOwner)] }
        : cleanedOwner;
    const docs = await houses_1.default.find({ ownerId: ownerFilter })
        .lean()
        .exec();
    const matched = docs.find((item) => String(item.houseCode ?? "").trim().toLowerCase() === cleanedCode.toLowerCase());
    if (!matched) {
        throw new Error(`No house was found with house code '${cleanedCode}' for owner '${cleanedOwner}'.`);
    }
    return { ...matched, _id: String(matched._id) };
}
async function executeTsAgentInvoke(params) {
    const { userId, prompt, context } = params;
    const role = extractRole(context);
    const houseCode = extractHouseCode(context, prompt);
    if (!houseCode) {
        return {
            status: "failed",
            steps: [],
            error: "Provide a houseCode to look up a house.",
        };
    }
    if (role === "owner") {
        try {
            const house = await findHouseByCodeForOwner(houseCode, userId);
            const resolvedCode = String(house.houseCode ?? houseCode);
            const resolvedId = String(house._id ?? "").trim();
            return {
                status: "completed",
                steps: [
                    {
                        stepIndex: 0,
                        nodeOrAgent: "owner_house_lookup",
                        toolName: "findHouseByCodeForOwner",
                        summary: `Resolved house ${resolvedCode} for owner ${userId}.`,
                    },
                    {
                        stepIndex: 1,
                        nodeOrAgent: "owner_status_summary",
                        toolName: null,
                        summary: `Prepared house summary for ${resolvedCode}.`,
                    },
                ],
                proposedAction: null,
                output: {
                    role: "owner",
                    houseCode: resolvedCode,
                    houseId: resolvedId,
                    city: house.city ?? null,
                    state: house.state ?? null,
                    street: house.street ?? null,
                    RentPrice: house.RentPrice ?? null,
                    checkIn: context.checkIn ?? null,
                    checkOut: context.checkOut ?? null,
                },
                error: null,
            };
        }
        catch (err) {
            return {
                status: "failed",
                steps: [
                    {
                        stepIndex: 0,
                        nodeOrAgent: "owner_house_lookup",
                        toolName: "findHouseByCodeForOwner",
                        summary: `Owner house lookup failed for code ${houseCode}.`,
                    },
                ],
                error: err?.message || "Owner house lookup failed.",
            };
        }
    }
    let house;
    try {
        house = await findAvailableHouseByCode(houseCode);
    }
    catch (err) {
        return {
            status: "failed",
            steps: [
                {
                    stepIndex: 0,
                    nodeOrAgent: "house_lookup",
                    toolName: "findAvailableHouseByCode",
                    summary: `House lookup failed for code ${houseCode}.`,
                },
            ],
            error: err?.message || "House lookup failed.",
        };
    }
    const houseId = String(house._id ?? "").trim();
    const ownerId = String(house.ownerId ?? "").trim();
    if (!houseId || !ownerId) {
        return {
            status: "failed",
            steps: [
                {
                    stepIndex: 0,
                    nodeOrAgent: "house_lookup",
                    toolName: "findAvailableHouseByCode",
                    summary: `Found house ${houseCode}, but its owner or ID is missing.`,
                },
            ],
            error: "The available house record is missing its ownerId or database ID.",
        };
    }
    const location = [
        String(house.city ?? "").trim(),
        String(house.state ?? "").trim(),
    ]
        .filter(Boolean)
        .join(", ");
    return {
        status: "awaiting_approval",
        steps: [
            {
                stepIndex: 0,
                nodeOrAgent: "house_lookup",
                toolName: "findAvailableHouseByCode",
                summary: `Found available house ${houseCode}.`,
            },
            {
                stepIndex: 1,
                nodeOrAgent: "booking_planner",
                toolName: "confirmBookingInBackend",
                summary: `Prepared the booking proposal for house ${houseCode}.`,
            },
        ],
        proposedAction: {
            toolName: "confirmBookingInBackend",
            actionSummary: location
                ? `Create a booking for ${houseCode} in ${location}`
                : `Create a booking for ${houseCode}`,
            payload: {
                ownerId,
                ownerfullname: house.ownerfullname ?? null,
                owneremail: house.owneremail ?? null,
                tenantId: userId,
                tenantfullname: context.tenantfullname ?? null,
                tenantemail: context.tenantemail ?? null,
                houseId,
                houseCode: String(house.houseCode ?? houseCode),
                state: house.state ?? null,
                city: house.city ?? null,
                street: house.street ?? null,
                image: house.image ?? null,
                RentPrice: house.RentPrice ?? null,
                checkIn: context.checkIn ?? null,
                checkOut: context.checkOut ?? null,
            },
        },
        output: null,
        error: null,
    };
}
async function executeTsAgentResume(params) {
    const { runId, userId, payload, note } = params;
    const ownerId = firstNonEmpty(payload.ownerId);
    const houseId = firstNonEmpty(payload.houseId, payload.propertyId);
    const houseCode = firstNonEmpty(payload.houseCode, payload.house_code);
    const missing = [
        !ownerId ? "ownerId" : null,
        !houseId ? "houseId" : null,
        !houseCode ? "houseCode" : null,
    ].filter(Boolean);
    if (missing.length > 0) {
        return {
            status: "failed",
            steps: [
                {
                    stepIndex: 1,
                    nodeOrAgent: "hitl_gate",
                    toolName: "confirmBookingInBackend",
                    summary: "The approved booking is missing required house fields.",
                },
            ],
            error: `Approved booking is missing required house data: ${missing.join(", ")}.`,
        };
    }
    try {
        // Idempotency check matching X-Run-Id behavior
        const existing = await booking_1.default.findOne({ agentRunId: runId })
            .lean()
            .exec();
        if (existing) {
            return {
                status: "completed",
                steps: [
                    {
                        stepIndex: 1,
                        nodeOrAgent: "hitl_gate",
                        toolName: "confirmBookingInBackend",
                        summary: "Approved booking already existed for this run.",
                    },
                ],
                proposedAction: null,
                output: {
                    approved: true,
                    booking: {
                        booking: existing,
                        bookingId: String(existing._id ?? ""),
                        message: "Agent booking already exists for this run.",
                    },
                },
                error: null,
            };
        }
        // Resolve tenant identity from User model if available
        const effectiveTenantId = firstNonEmpty(userId, payload.tenantId);
        const tenantObjectId = parseObjectIdOrNull(effectiveTenantId);
        let tenantfullname = firstNonEmpty(payload.tenantfullname) ?? "";
        let tenantemail = firstNonEmpty(payload.tenantemail) ?? "";
        if (tenantObjectId && user_1.default) {
            const userDoc = await user_1.default.findById(tenantObjectId).lean().exec();
            if (userDoc) {
                tenantfullname =
                    tenantfullname || userDoc.fullname || userDoc.fullName || userDoc.name || "";
                tenantemail = tenantemail || userDoc.email || "";
            }
        }
        const now = new Date();
        const checkInStr = firstNonEmpty(payload.checkIn, payload.check_in);
        const checkOutStr = firstNonEmpty(payload.checkOut, payload.check_out);
        const checkIn = parseIsoDateOrDefault(checkInStr, now);
        const checkOut = parseIsoDateOrDefault(checkOutStr, checkIn);
        const leftDays = Math.max(0, Math.round((checkOut.getTime() - checkIn.getTime()) / 86_400_000));
        const nightlyRate = Number(payload.RentPrice ?? 0) || 0;
        const cleanedNote = firstNonEmpty(note, payload.approvalNote)?.slice(0, 500) ?? "";
        const bookingPayload = {
            ownerId: parseObjectIdOrNull(ownerId) ?? ownerId,
            ownerfullname: firstNonEmpty(payload.ownerfullname) ?? "",
            owneremail: firstNonEmpty(payload.owneremail) ?? "",
            tenantId: tenantObjectId ?? effectiveTenantId,
            tenantfullname,
            tenantemail,
            houseId: parseObjectIdOrNull(houseId) ?? houseId,
            houseCode,
            state: firstNonEmpty(payload.state) ?? "",
            city: firstNonEmpty(payload.city) ?? "",
            street: firstNonEmpty(payload.street) ?? "",
            image: firstNonEmpty(payload.image) ?? "",
            bookedAt: now,
            ownerChecked: false,
            approvalStatus: "approved_by_agent",
            approvalNote: cleanedNote,
            agentRunId: runId,
            leftdays: leftDays,
            ContractInitDay: checkIn,
            initialAmountToPay: Number((nightlyRate * Math.max(1, leftDays)).toFixed(2)),
            paymentStatus: "unpaid",
            notification: `Agent stay ${checkInStr || ""} to ${checkOutStr || ""}`.slice(0, 100),
            contract: false,
            maintenaceRequest: "",
            maintenaceRequestStatus: "None",
            lastPaymentDate: now,
            createdAt: now,
            updatedAt: now,
        };
        const created = await booking_1.default.create(bookingPayload);
        // Mark house booked: true
        const houseQuery = mongoose_1.Types.ObjectId.isValid(houseId)
            ? { $or: [{ _id: houseId }, { houseCode: houseId }, { houseId }] }
            : { $or: [{ houseCode: houseId }, { houseId }] };
        const updatedHouse = await houses_1.default.findOneAndUpdate(houseQuery, { $set: { booked: true, updatedAt: new Date() } }, { new: true }).exec();
        return {
            status: "completed",
            steps: [
                {
                    stepIndex: 1,
                    nodeOrAgent: "hitl_gate",
                    toolName: "confirmBookingInBackend",
                    summary: "Approved and created the booking in the backend.",
                },
            ],
            proposedAction: null,
            output: {
                approved: true,
                booking: {
                    booking: created,
                    bookingId: String(created?._id ?? ""),
                    houseBookedUpdated: Boolean(updatedHouse),
                    message: "Agent booking created successfully.",
                },
            },
            error: null,
        };
    }
    catch (err) {
        return {
            status: "failed",
            steps: [
                {
                    stepIndex: 1,
                    nodeOrAgent: "hitl_gate",
                    toolName: "confirmBookingInBackend",
                    summary: "The approved booking could not be created.",
                },
            ],
            error: err?.message || "The approved booking could not be created.",
        };
    }
}
// ---------------------------------------------------------------------------
// Response Formatters & Controllers
// ---------------------------------------------------------------------------
function toApprovalSummary(doc) {
    return {
        id: doc._id.toString(),
        runId: doc.runId.toString(),
        threadId: doc.threadId,
        toolName: doc.toolName,
        actionSummary: doc.actionSummary,
        proposedPayload: doc.proposedPayload,
        status: doc.status,
        decisionNote: doc.decisionNote,
        decidedAt: doc.decidedAt,
        createdAt: doc.createdAt,
    };
}
function toRunResponse(run, approval) {
    return {
        id: run._id.toString(),
        threadId: run.threadId,
        userId: run.userId,
        status: run.status,
        prompt: run.prompt,
        steps: run.steps ?? [],
        pendingApproval: approval && approval.status === "pending" ? toApprovalSummary(approval) : null,
        output: run.output ?? null,
        error: run.error ?? null,
        createdAt: run.createdAt,
        updatedAt: run.updatedAt,
    };
}
async function applyAgentOutcome(run, outcome, appendSteps = false) {
    if (Array.isArray(outcome.steps) && outcome.steps.length > 0) {
        const mapped = outcome.steps.map((step, idx) => ({
            stepIndex: appendSteps ? (run.steps?.length ?? 0) + idx : step.stepIndex ?? idx,
            nodeOrAgent: step.nodeOrAgent,
            toolName: step.toolName ?? null,
            summary: step.summary,
            timestamp: step.timestamp ? new Date(step.timestamp) : new Date(),
        }));
        run.steps = appendSteps ? [...(run.steps ?? []), ...mapped] : mapped;
    }
    if (outcome.status === "awaiting_approval") {
        if (!outcome.proposedAction) {
            run.status = "failed";
            run.error = "Agent paused for approval without proposedAction";
            run.pendingApprovalId = null;
            await run.save();
            return toRunResponse(run);
        }
        const approval = await AgentApprovalModel.create({
            runId: run._id,
            threadId: run.threadId,
            userId: run.userId,
            toolName: outcome.proposedAction.toolName,
            actionSummary: outcome.proposedAction.actionSummary,
            proposedPayload: outcome.proposedAction.payload ?? {},
            status: "pending",
            decisionNote: null,
            decidedAt: null,
        });
        run.status = "awaiting_approval";
        run.pendingApprovalId = approval._id;
        await run.save();
        return toRunResponse(run, approval);
    }
    if (outcome.status === "failed") {
        run.status = "failed";
        run.pendingApprovalId = null;
        run.error = outcome.error || "Agent execution failed";
        await run.save();
        return toRunResponse(run);
    }
    run.status = "completed";
    run.pendingApprovalId = null;
    run.output = outcome.output ?? null;
    run.error = null;
    await run.save();
    return toRunResponse(run);
}
const startAgentRun = async (req, res) => {
    const userId = extractUserId(req);
    if (!userId) {
        return res.status(401).json({ message: "Authenticated user ID is missing" });
    }
    const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    if (!prompt) {
        return res.status(400).json({ message: "prompt is required" });
    }
    const threadId = typeof req.body?.threadId === "string" && req.body.threadId.trim()
        ? req.body.threadId.trim()
        : `thread_${(0, crypto_1.randomUUID)()}`;
    const run = await AgentRunModel.create({
        threadId,
        userId,
        status: "running",
        prompt,
        steps: [],
        pendingApprovalId: null,
        output: null,
        error: null,
    });
    try {
        const outcome = await executeTsAgentInvoke({
            userId,
            prompt,
            context: req.body?.context ?? {},
        });
        const dto = await applyAgentOutcome(run, outcome, false);
        return res.status(200).json(dto);
    }
    catch (err) {
        run.status = "failed";
        run.error = err?.message || "Agent invocation failed";
        await run.save();
        return res.status(500).json(toRunResponse(run));
    }
};
exports.startAgentRun = startAgentRun;
const listAgentRuns = async (req, res) => {
    const userId = extractUserId(req);
    if (!userId) {
        return res.status(401).json({ message: "Authenticated user ID is missing" });
    }
    const rawLimit = Number(req.query.limit ?? 20);
    const limit = Number.isFinite(rawLimit)
        ? Math.min(Math.max(Math.trunc(rawLimit), 1), 100)
        : 20;
    const runs = await AgentRunModel.find({ userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .exec();
    const pendingIds = runs
        .map((r) => r.pendingApprovalId)
        .filter((id) => Boolean(id));
    const approvals = pendingIds.length
        ? await AgentApprovalModel.find({ _id: { $in: pendingIds }, userId }).exec()
        : [];
    const byId = new Map(approvals.map((a) => [a._id.toString(), a]));
    return res.json(runs.map((run) => toRunResponse(run, run.pendingApprovalId ? byId.get(run.pendingApprovalId.toString()) ?? null : null)));
};
exports.listAgentRuns = listAgentRuns;
const getAgentRunById = async (req, res) => {
    const userId = extractUserId(req);
    if (!userId) {
        return res.status(401).json({ message: "Authenticated user ID is missing" });
    }
    const runId = readSingleParam(req.params.runId);
    if (!mongoose_1.Types.ObjectId.isValid(runId)) {
        return res.status(400).json({ message: "Invalid run ID" });
    }
    const run = await AgentRunModel.findById(runId).exec();
    if (!run) {
        return res.status(404).json({ message: "Agent run not found" });
    }
    if (run.userId !== userId) {
        return res.status(403).json({ message: "Forbidden" });
    }
    const approval = run.pendingApprovalId
        ? await AgentApprovalModel.findOne({
            _id: run.pendingApprovalId,
            userId,
        }).exec()
        : null;
    return res.json(toRunResponse(run, approval));
};
exports.getAgentRunById = getAgentRunById;
const listPendingApprovals = async (req, res) => {
    const userId = extractUserId(req);
    if (!userId) {
        return res.status(401).json({ message: "Authenticated user ID is missing" });
    }
    const approvals = await AgentApprovalModel.find({ userId, status: "pending" })
        .sort({ createdAt: -1 })
        .exec();
    return res.json(approvals.map(toApprovalSummary));
};
exports.listPendingApprovals = listPendingApprovals;
const resolveAgentApproval = async (req, res) => {
    const userId = extractUserId(req);
    if (!userId) {
        return res.status(401).json({ message: "Authenticated user ID is missing" });
    }
    const decision = req.body?.decision;
    const note = typeof req.body?.note === "string" ? req.body.note.trim() : undefined;
    const approvalId = readSingleParam(req.params.approvalId);
    if (!mongoose_1.Types.ObjectId.isValid(approvalId)) {
        return res.status(400).json({ message: "Invalid approval ID" });
    }
    if (decision !== "approve" && decision !== "reject") {
        return res
            .status(400)
            .json({ message: 'decision must be "approve" or "reject"' });
    }
    const existing = await AgentApprovalModel.findById(approvalId).exec();
    if (!existing) {
        return res.status(404).json({ message: "Approval request not found" });
    }
    if (existing.userId !== userId) {
        return res.status(403).json({ message: "Forbidden" });
    }
    const nextStatus = decision === "approve" ? "approved" : "rejected";
    const claimed = await AgentApprovalModel.findOneAndUpdate({ _id: existing._id, userId, status: "pending" }, {
        $set: {
            status: nextStatus,
            decisionNote: note || null,
            decidedAt: new Date(),
        },
    }, { new: true }).exec();
    if (!claimed) {
        return res
            .status(409)
            .json({ message: `Approval request is already ${existing.status}` });
    }
    const run = await AgentRunModel.findById(claimed.runId).exec();
    if (!run) {
        return res.status(404).json({ message: "Associated agent run not found" });
    }
    if (decision === "reject") {
        run.status = "rejected";
        run.pendingApprovalId = null;
        run.steps = [
            ...(run.steps ?? []),
            {
                stepIndex: run.steps?.length ?? 0,
                nodeOrAgent: "hitl_gate",
                toolName: "confirmBookingInBackend",
                summary: note || "Action rejected by user",
                timestamp: new Date(),
            },
        ];
        run.output = { approved: false, reason: note || "Action rejected by user" };
        await run.save();
        return res.json(toRunResponse(run, claimed));
    }
    run.status = "running";
    run.pendingApprovalId = null;
    await run.save();
    try {
        const outcome = await executeTsAgentResume({
            runId: run._id.toString(),
            userId,
            payload: claimed.proposedPayload ?? {},
            note,
        });
        const dto = await applyAgentOutcome(run, outcome, true);
        return res.status(200).json(dto);
    }
    catch (err) {
        run.status = "failed";
        run.error = err?.message || "Resuming agent run failed";
        await run.save();
        return res.status(500).json(toRunResponse(run));
    }
};
exports.resolveAgentApproval = resolveAgentApproval;
