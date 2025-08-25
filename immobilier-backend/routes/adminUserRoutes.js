const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const adminOnly = require('../middleware/adminMiddleware');
const { listUsers, createUser, updateRole, toggleBan } = require('../controllers/adminUserController');

// All routes require auth + admin
router.get('/', protect, adminOnly, listUsers);
router.post('/', protect, adminOnly, createUser);
router.patch('/:id/role', protect, adminOnly, updateRole);
router.patch('/:id/ban', protect, adminOnly, toggleBan);

module.exports = router;
