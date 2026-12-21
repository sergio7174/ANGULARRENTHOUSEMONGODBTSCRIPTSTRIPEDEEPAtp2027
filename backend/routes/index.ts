"use strict";

import express, { Request, Response, Router } from "express";
import Stripe from "stripe";
import Booking from "../models/booking";
import House from "../models/houses";

const router: Router = express.Router();

import userRoutes from "./userRoutes";
import houseRoutes from "./houseRoutes";
import bookingRoutes from "./bookingRoutes";
import authRoutes from "./authRoutes";
import metricsRoutes from "./metricsRoutes";
import agentRoutes from "./agentRoutes";

router.use("/", userRoutes);
router.use("/api/auth", authRoutes);
router.use("/api/house", houseRoutes);
router.use("/api/booking", bookingRoutes);
router.use("/api/user", userRoutes);
router.use("/api/metrics", metricsRoutes);
router.use("/api/agent", agentRoutes);



export default router;