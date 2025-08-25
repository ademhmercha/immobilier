const Notification = require("../models/Notification");

// GET /api/notifications
// Public: returns latest notifications (all users)
const listNotifications = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const notifications = await Notification.find()
      .sort({ createdAt: -1 })
      .limit(limit);
    res.json({ notifications });
  } catch (error) {
    console.error("Erreur lors de la récupération des notifications:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

module.exports = {
  listNotifications,
};
