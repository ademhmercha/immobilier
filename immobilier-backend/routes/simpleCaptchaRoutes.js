const express = require('express');
const router = express.Router();
const { getChallenge, validateAnswer } = require('../controllers/simpleCaptchaController');

router.get('/challenge', getChallenge);
router.post('/validate', validateAnswer);

module.exports = router;
