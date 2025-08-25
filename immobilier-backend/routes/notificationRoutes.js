const express = require("express");
const { listNotifications } = require("../controllers/notificationController");

const router = express.Router();

// Public route to list notifications
router.get("/", listNotifications);

module.exports = router;
