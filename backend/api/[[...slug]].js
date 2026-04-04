import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import cookieParser from "cookie-parser";
import csrf from "csurf";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import dotenv from "dotenv";

import connectDB from "../config/db.js";
import authRoutes from "../routes/auth.routes.js";
import tenantRoutes from "../routes/tenant.routes.js";
import productRoutes from "../routes/product.routes.js";
import saleRoutes from "../routes/sale.routes.js";
import dashboardRoutes from "../routes/dashboard.routes.js";
import userRoutes from "../routes/user.routes.js";
import emailRoutes from "../routes/email.routes.js";
import customerRoutes from "../routes/customer.routes.js";
import activityRoutes from "../routes/activity.routes.js";
import { swaggerSpec } from "../docs/swagger.js";
import { notFound, errorHandler } from "../middleware/error.middleware.js";
import { sendSuccess } from "../utils/apiResponse.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env") });

// Initialize Express app
const app = express();

app.set("trust proxy", 1);

// Initialize MongoDB connection
let mongoConnected = false;
let mongoPromise = null;

const initializeDB = async () => {
  if (mongoConnected) return;
  if (mongoPromise) return mongoPromise;
  
  mongoPromise = connectDB().then(() => {
    mongoConnected = true;
  });
  
  return mongoPromise;
};

const configuredOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = configuredOrigins.length > 0 ? configuredOrigins : ["http://localhost:5173"];

const isProduction = process.env.NODE_ENV === "production";
const cookieSameSite = isProduction ? "none" : "lax";

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    optionsSuccessStatus: 200,
  })
);

app.use(helmet());
app.use(morgan("combined"));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(cookieParser());

// Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { data: null, meta: null, error: { message: "Too many login attempts. Try again later." } },
});

const salesLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { data: null, meta: null, error: { message: "Too many sales requests. Try again shortly." } },
});

const authSensitiveLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { data: null, meta: null, error: { message: "Too many auth requests. Try again later." } },
});

const csrfProtection = csrf({
  cookie: {
    httpOnly: true,
    secure: isProduction,
    sameSite: cookieSameSite,
  },
});

app.get("/api/v1/health", (_req, res) => {
  return sendSuccess(res, { data: { status: "ok", message: "API is healthy" } });
});

app.get("/api/v1/csrf-token", csrfProtection, (req, res) => {
  return sendSuccess(res, { data: { csrfToken: req.csrfToken() } });
});

app.use("/api/v1/auth/login", authLimiter);
app.use("/api/v1/auth/register", authLimiter);
app.use("/api/v1/auth/refresh", authSensitiveLimiter);
app.use("/api/v1/auth/invites/accept", authSensitiveLimiter);
app.use("/api/v1/auth/logout", authSensitiveLimiter);
app.use("/api/v1/auth/me", authSensitiveLimiter);
app.use("/api/v1/sales", salesLimiter);

// Legacy /api aliases get the same rate limits.
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth/refresh", authSensitiveLimiter);
app.use("/api/auth/invites/accept", authSensitiveLimiter);
app.use("/api/auth/logout", authSensitiveLimiter);
app.use("/api/auth/me", authSensitiveLimiter);
app.use("/api/sales", salesLimiter);

app.use(csrfProtection);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/tenants", tenantRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/sales", saleRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/customers", customerRoutes);
app.use("/api/v1/activity-logs", activityRoutes);
app.use("/api/v1", emailRoutes);
app.use("/api/v1/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Temporary backward compatibility aliases for clients still using /api/* paths.
app.get("/api/csrf-token", (req, res) => {
  return res.redirect(307, "/api/v1/csrf-token");
});
app.use("/api/auth", authRoutes);
app.use("/api/tenants", tenantRoutes);
app.use("/api/products", productRoutes);
app.use("/api/sales", saleRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/users", userRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/activity-logs", activityRoutes);
app.use("/api", emailRoutes);
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use(notFound);
app.use(errorHandler);

// Export handler for Vercel serverless functions
export default async (req, res) => {
  await initializeDB();
  return app(req, res);
};
