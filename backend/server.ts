// backend/server.ts
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import bodyParser from "body-parser";
import methodOverride from "method-override";
import Stripe from "stripe";
import connectDb from "./config/db";
import Booking from "./models/booking";
import router from "./routes/index";

dotenv.config();

const app = express();

// Initialize Stripe with proper typing
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      // @ts-expect-error This integration intentionally remains pinned to its existing API version.
      apiVersion: "2023-10-16",
    })
  : null;

// Connect to database
connectDb();

const allowedOrigins = (
  process.env.CLIENT_URL || "http://localhost:3000,http://localhost:4200,http://localhost:8000"
)
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-User-Id"],
  })
);

app.use("/uploads", express.static("uploads"));

// Stripe Webhook must receive the raw body BEFORE JSON/urlencoded parsers run
app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  async (req: Request, res: Response): Promise<any> => {
    if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
      return res.status(500).json({ message: "Stripe webhook is not configured" });
    }

    const sig = req.headers["stripe-signature"];

    // TS requires sig to be a string
    if (!sig || typeof sig !== "string") {
      return res.status(400).send("Webhook Error: Missing stripe-signature header");
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err: any) {
      console.error("Webhook signature verification failed:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
      if (event.type === "checkout.session.completed") {
        // Cast to Stripe.Checkout.Session to access metadata correctly
        const session = event.data.object as Stripe.Checkout.Session;
        const bookingId = session.metadata?.bookingId;

        if (!bookingId) {
          console.warn(
            `Webhook checkout.session.completed missing metadata.bookingId (event: ${event.id}, session: ${session.id})`
          );
          return res.json({ received: true });
        }

        if (session.payment_status !== "paid") {
          console.log(
            `Skipping booking ${bookingId} update: session.payment_status is "${session.payment_status}" (session: ${session.id})`
          );
          return res.json({ received: true });
        }

        const existingBooking = await Booking.findById(bookingId);
        if (!existingBooking) {
          console.warn(`Booking not found for bookingId: ${bookingId} (event: ${event.id})`);
          return res.json({ received: true });
        }

        // Note: You need to make sure your IBooking interface has these properties defined
        const alreadyPaid =
          existingBooking.paymentStatus === "paid" ||
          (existingBooking as any).paymentstatus === "paid"; // Cast if your schema has typos

        if (alreadyPaid && existingBooking.stripeSessionId === session.id) {
          console.log(
            `Idempotent skip: booking ${bookingId} already marked paid for session ${session.id} (event: ${event.id})`
          );
          return res.json({ received: true });
        }

        const paidTimestamp = existingBooking.paidAt || new Date();

        const updated = await Booking.findByIdAndUpdate(
          bookingId,
          {
            paymentStatus: "paid",
            paymentstatus: "paid", // Keep if your DB relies on this casing
            stripeSessionId: session.id,
            paidAt: paidTimestamp,
          },
          { new: true }
        );

        console.log(
          "Booking marked paid:",
          String(updated?._id),
          "| session:",
          updated?.stripeSessionId,
          "| paidAt:",
          updated?.paidAt
        );
      }

      return res.json({ received: true });
    } catch (err: any) {
      console.error("Error processing webhook event:", event.id, err);
      return res.status(500).json({ message: "Webhook handler error" });
    }
  }
);

// Standard body parsers for all normal JSON/form routes
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));

app.set("port", process.env.PORT || 3001);

app.get("/", (req: Request, res: Response) => {
  res.send("Hi");
});

app.use(methodOverride("_method", { methods: ["POST", "GET"] }));
app.use("/", router);

app.listen(app.get("port"), () => {
  console.log(`Server running at http://localhost:${app.get("port")}`);
});

/**
 * Auth middleware for agentRoutes:
 * - In production, expects a Bearer token (wire your JWT verifier here).
 * - In non-production dev, allows X-User-Id so Angular can test before JWT login is wired.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction): any {
  const reqAny = req as any;
  if (reqAny.user?.id || reqAny.user?.sub || reqAny.user?.userId) {
    return next();
  }

  const authHeader = req.header("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    // TODO: Replace with your real JWT verification (e.g. jsonwebtoken.verify)
    // and attach decoded claims to reqAny.user.
    return next();
  }

  const devUserId = req.header("x-user-id")?.trim();
  if (process.env.NODE_ENV !== "production" && devUserId) {
    reqAny.user = { id: devUserId };
    return next();
  }

  return res.status(401).json({ message: "Authentication required" });
}