import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";

import connectDB from "./config/db.js";

app.get("/healthz", (req, res) => {
  res.status(200).json({
    status: "ok",
  });
});

// Routes
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import donationRoutes from "./routes/donationRoutes.js";
import receiverRoutes from "./routes/receiverRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import organisationRoutes from "./routes/organisationRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";

import { webhookHandler } from "./controllers/paymentControllerV2.js";

// Config
import { globalLimiter, authLimiter } from "./config/rateLimiter.js";
import { errorHandler } from "./middleware/errorHandler.js";

// Cron
import "./config/cron.js";

dotenv.config();
connectDB();

const app = express();

// Security
app.use(helmet({ contentSecurityPolicy: false, }));
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      process.env.CLIENT_URL,
    ],
    credentials: true,
  })
);

// Rate limiting
app.use(globalLimiter);
app.use("/api/auth", authLimiter);

app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json" }),
  webhookHandler
);

// Body parser
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/receiver", receiverRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/organisations", organisationRoutes);
app.use("/api/payments", paymentRoutes);

// Health check
app.get("/", (req, res) => {
  res.send("NeighborGood API running...");
});

// Error handler
app.use(errorHandler);

// Start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
