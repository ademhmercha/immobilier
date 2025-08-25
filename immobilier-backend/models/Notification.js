const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["meuble", "location"], required: true },
    refId: { type: mongoose.Schema.Types.ObjectId, required: true },
    titre: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
