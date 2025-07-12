const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const isAdmin = require('../middleware/isAdmin');

router.get('/me', auth, (req, res) => {
  res.json({ message: 'Tu es connecté', user: req.user });
});

router.get('/admin-only', auth, isAdmin, (req, res) => {
  res.json({ message: 'Bienvenue Admin 👑' });
});

module.exports = router;
