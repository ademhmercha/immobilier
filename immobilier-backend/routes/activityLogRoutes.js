const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const isAdmin = require('../middleware/isAdmin');
const {
  getMyActivityLogs,
  getUserActivityLogs,
  getAllActivityLogs
} = require('../controllers/activityLogController');

// Protected routes (user must be logged in)
router.get('/me', protect, getMyActivityLogs);

// Admin routes
router.get('/user/:userId', protect, isAdmin, getUserActivityLogs);
router.get('/', protect, isAdmin, getAllActivityLogs);

module.exports = router;
