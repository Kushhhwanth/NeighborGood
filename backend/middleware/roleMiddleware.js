const roleMiddleware = (requiredRole) => {
  return (req, res, next) => {
    if (!req.user || req.user.role !== requiredRole) {
      return res.status(403).json({
        message: `Only ${requiredRole}s can access this`,
      });
    }
    next();
  };
};

export default roleMiddleware;