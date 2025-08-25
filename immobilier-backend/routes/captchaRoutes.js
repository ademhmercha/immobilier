const express = require('express');
const router = express.Router();
const { registerCaptcha, validateCaptcha } = require('../controllers/captchaController');

router.get('/register', registerCaptcha);
router.post('/validate', validateCaptcha);

module.exports = router;
