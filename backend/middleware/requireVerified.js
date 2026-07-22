const requireVerified = (req, res, next) => {
  if (
    req.user.role === "receiver" &&
    req.user.verificationStatus !== "approved"
  ) {
    return res.status(403).json({
      message: "Receiver not verified by admin",
    });
  }

  next();
};

export default requireVerified;