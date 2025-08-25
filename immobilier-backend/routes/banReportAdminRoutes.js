const express = require('express');
const router = express.Router();
const { listReports, resolveReport } = require('../controllers/banReportController');
const { protect } = require('../middleware/authMiddleware');
const isAdmin = require('../middleware/adminMiddleware');

// Admin endpoints
router.get('/ban-appeals', protect, isAdmin, listReports);
router.patch('/ban-appeals/:id/resolve', protect, isAdmin, resolveReport);

module.exports = router;
