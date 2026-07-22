import { error as logError } from "../utils/logger.js";

export const errorHandler = (err, req, res, next) => {
  logError(err.stack || err.message);

  res.status(err.statusCode || 500).json({
    message: err.message || "Server error",
  });
};