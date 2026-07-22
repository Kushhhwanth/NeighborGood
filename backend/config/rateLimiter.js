import rateLimit from "express-rate-limit";

const isLocalDevRequest = (req) => {
  const ip = req.ip || req.socket?.remoteAddress || "";
  const host = req.hostname || req.headers.host || "";

  return (
    ip === "::1" ||
    ip === "127.0.0.1" ||
    ip === "::ffff:127.0.0.1" ||
    host.includes("localhost") ||
    host.includes("127.0.0.1")
  );
};

const isDev = process.env.NODE_ENV !== "production";

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  // Disable throttling in local development.
  skip: () => isDev,
  handler: (req, res) => {
    res.status(429).json({
      message: "Too many requests, please try again later",
    });
  },
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  // Avoid throttling local development via Vite proxy.
  skip: (req) => isDev || isLocalDevRequest(req),
  handler: (req, res) => {
    res.status(429).json({
      message: "Too many login attempts, try again later",
    });
  },
});
