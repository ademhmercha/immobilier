const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");
const cors = require("cors");
const http = require("http");
const { initSocket } = require("./socket");
const { requestLogger } = require("./utils/logger");

dotenv.config();

const app = express();
const server = http.createServer(app);

// Middleware CORS
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  optionsSuccessStatus: 204
}));
// Handle preflight for all routes
app.options("*", cors());

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware (must be after auth middleware)
app.use(requestLogger());
// Captcha routes (only simple captcha)
app.use('/api/simple-captcha', require('./routes/simpleCaptchaRoutes'));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Connect to MongoDB
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/meubles", require("./routes/meubleRoutes"));
app.use("/api/locations", require("./routes/locationRoutes"));
app.use("/api/chat", require("./routes/chatRoutes"));
app.use("/api/notifications", require("./routes/notificationRoutes"));
app.use("/api/admin/users", require("./routes/adminUserRoutes"));
app.use("/api/activity-logs", require("./routes/activityLogRoutes"));
// Ban appeal routes
app.use("/api", require("./routes/banReportPublicRoutes"));

// User routes
app.use("/api/admin", require("./routes/banReportAdminRoutes"));

// Route de test
app.get("/", (req, res) => {
  res.json({ message: "API Immobilier - Serveur en fonctionnement" });
});

// Gestion des erreurs 404
app.use("*", (req, res) => {
  res.status(404).json({ message: "Route non trouvée" });
});

// Gestion des erreurs globales
app.use((error, req, res, next) => {
  console.error("Erreur serveur:", error);
  res.status(500).json({ message: "Erreur interne du serveur" });
});

const PORT = process.env.PORT || 5000;

// Initialize Socket.IO
initSocket(server);

server.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Serveur démarré sur le port ${PORT}`);
  console.log(`📍 URL: http://localhost:${PORT}`);
});


