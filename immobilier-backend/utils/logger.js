const ActivityLog = require('../models/ActivityLog');

/**
 * Logs an activity to the database
 * @param {Object} options - Log options
 * @param {String} options.userId - ID of the user performing the action
 * @param {String} options.action - Action type (e.g., 'LOGIN', 'FURNITURE_CREATE')
 * @param {Object} options.req - Express request object
 * @param {Object} options.details - Additional details about the action
 * @param {String} [options.status='SUCCESS'] - Status of the action
 * @returns {Promise<void>}
 */
const logActivity = async ({
  userId,
  action,
  req,
  details = {},
  status = 'SUCCESS'
}) => {
  try {
    const ipAddress = req.headers['x-forwarded-for'] || 
                     req.connection.remoteAddress || 
                     req.socket.remoteAddress ||
                     (req.connection.socket ? req.connection.socket.remoteAddress : null);

    await ActivityLog.create({
      user: userId,
      action,
      ipAddress,
      userAgent: req?.headers?.['user-agent'] || 'unknown',
      details,
      status
    });
  } catch (error) {
    console.error('Failed to log activity:', error);
    // Don't throw error to not break the main functionality
  }
};

/**
 * Middleware to log API requests
 * @returns {Function} Express middleware function
 */
const requestLogger = () => {
  return async (req, res, next) => {
    // Skip logging for certain paths
    const excludedPaths = ['/api/activity-logs', '/health'];
    if (excludedPaths.some(path => req.path.startsWith(path))) {
      return next();
    }

    // Log the request
    if (req.user) {
      let action = 'UNKNOWN';
      const method = req.method.toUpperCase();
      const path = req.path;

      // Map routes to actions
      if (path.includes('/auth/login')) action = 'LOGIN';
      else if (path.includes('/auth/register')) action = 'REGISTER';
      else if (path.includes('/auth/change-password')) action = 'PASSWORD_CHANGE';
      else if (path.includes('/profile')) action = 'PROFILE_UPDATE';
      else if (path.includes('/meubles')) {
        if (method === 'POST') action = 'FURNITURE_CREATE';
        else if (method === 'PUT' || method === 'PATCH') action = 'FURNITURE_UPDATE';
        else if (method === 'DELETE') action = 'FURNITURE_DELETE';
      } else if (path.includes('/locations')) {
        if (method === 'POST') action = 'LOCATION_CREATE';
        else if (method === 'PUT' || method === 'PATCH') action = 'LOCATION_UPDATE';
        else if (method === 'DELETE') action = 'LOCATION_DELETE';
      } else if (path.includes('/messages')) {
        if (method === 'POST') action = 'MESSAGE_SEND';
        else if (method === 'DELETE') action = 'MESSAGE_DELETE';
      } else if (path.includes('/admin/users') && (method === 'PUT' || method === 'PATCH')) {
        if (req.body.role) action = 'ROLE_CHANGE';
        else if (req.body.isBanned !== undefined) {
          action = req.body.isBanned ? 'USER_BAN' : 'USER_UNBAN';
        }
      }

      if (action !== 'UNKNOWN') {
        logActivity({
          userId: req.user._id,
          action,
          req,
          details: {
            method,
            path,
            params: req.params,
            query: req.query,
            // Don't log full request body for security
            body: method === 'GET' ? undefined : 
                 { ...req.body, password: undefined, token: undefined }
          }
        }).catch(console.error);
      }
    }

    next();
  };
};

module.exports = {
  logActivity,
  requestLogger
};
