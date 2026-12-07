const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Verifies the Bearer JWT token and attaches the authenticated user to req.user.
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Missing or malformed Bearer token.',
      });
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET || 'a-string-secret-at-least-256-bits-long';
    const decoded = jwt.verify(token, secret);

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Token is valid, but the associated user no longer exists.',
      });
    }

    if (user.storeStatus === 'Suspended' && !decoded.launchedByAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended by Trusify Admin.',
      });
    }

    req.user = user;
    req.launchedByAdmin = Boolean(decoded.launchedByAdmin);
    req.adminInspectorId = decoded.adminId || null;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
      error: error.message,
    });
  }
};

/**
 * Attaches req.user when a valid Bearer token is provided, without blocking anonymous requests.
 */
const optionalProtect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET || 'a-string-secret-at-least-256-bits-long';
    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id).select('-password');
    if (user) {
      req.user = user;
    }
    next();
  } catch {
    next();
  }
};

/**
 * Role-Based Access Control guard.
 * Usage: authorizeRoles('admin'), authorizeRoles('seller', 'admin')
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Role '${req.user.role}' cannot access this resource. Required: ${allowedRoles.join(', ')}.`,
      });
    }

    next();
  };
};

module.exports = {
  protect,
  optionalProtect,
  authorizeRoles,
};
