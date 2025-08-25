const ActivityLog = require('../models/ActivityLog');
const { ErrorResponse } = require('../utils/errorResponse');

/**
 * @desc    Get activity logs for the current user
 * @route   GET /api/activity-logs/me
 * @access  Private
 */
const getMyActivityLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, action, startDate, endDate } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const query = { user: req.user._id };
    
    // Filter by action if provided
    if (action) {
      query.action = action;
    }
    
    // Filter by date range if provided
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }
    
    const [logs, total] = await Promise.all([
      ActivityLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('user', 'name email role')
        .lean(),
      ActivityLog.countDocuments(query)
    ]);
    
    res.status(200).json({
      success: true,
      count: logs.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: logs
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get activity logs for any user (admin only)
 * @route   GET /api/activity-logs/user/:userId
 * @access  Private/Admin
 */
const getUserActivityLogs = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20, action, startDate, endDate } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const query = { user: userId };
    
    // Filter by action if provided
    if (action) {
      query.action = action;
    }
    
    // Filter by date range if provided
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }
    
    const [logs, total] = await Promise.all([
      ActivityLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('user', 'name email role')
        .lean(),
      ActivityLog.countDocuments(query)
    ]);
    
    res.status(200).json({
      success: true,
      count: logs.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: logs
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all activity logs (admin only)
 * @route   GET /api/activity-logs
 * @access  Private/Admin
 */
const getAllActivityLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, userId, username, action, startDate, endDate } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    console.log('getAllActivityLogs called with:', { 
      page, 
      limit, 
      userId, 
      action, 
      startDate, 
      endDate,
      user: req.user // Vérifier l'utilisateur authentifié
    });
    
    const query = {};
    
    // Filter by user ID if provided
    if (userId) {
      query.user = userId;
    }
    
    // Filter by username if provided
    if (username) {
      // On va d'abord chercher les utilisateurs qui correspondent au nom
      const User = require('../models/User');
      const users = await User.find({
        name: { $regex: username, $options: 'i' }
      }).select('_id');
      
      // On filtre les logs par les IDs des utilisateurs trouvés
      if (users.length > 0) {
        query.user = { $in: users.map(u => u._id) };
      } else {
        // Si aucun utilisateur trouvé, on retourne un tableau vide
        query.user = { $in: [] };
      }
    }
    
    // Filter by action if provided
    if (action) {
      query.action = action;
    }
    
    // Filter by date range if provided
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }
    
    console.log('Query to execute:', JSON.stringify(query, null, 2));
    
    const [logs, total] = await Promise.all([
      ActivityLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('user', 'name email role')
        .lean(),
      ActivityLog.countDocuments(query)
    ]);
    
    res.status(200).json({
      success: true,
      count: logs.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: logs
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyActivityLogs,
  getUserActivityLogs,
  getAllActivityLogs
};
