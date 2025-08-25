const express = require('express');
const router = express.Router();
const { submitReport } = require('../controllers/banReportController');

// Public endpoint: submit a ban appeal
router.post('/ban-appeals', submitReport);

module.exports = router;
