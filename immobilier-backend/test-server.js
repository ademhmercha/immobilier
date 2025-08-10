const express = require("express");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const dotenv = require("dotenv");
const path = require("path");
const cors = require("cors");

dotenv.config();

const app = express();

// Middleware CORS
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Fonction pour démarrer MongoDB en mémoire
const startServer = async () => {
  try {
    // Démarrer MongoDB en mémoire
    const mongod = await MongoMemoryServer.create();
    const mongoUri = mongod.getUri();
    
    console.log("🗄️  MongoDB en mémoire démarré:", mongoUri);
    
    // Se connecter à MongoDB
    await mongoose.connect(mongoUri);
    console.log("✅ MongoDB connecté");

    // Créer un utilisateur admin par défaut
    const User = require("./models/User");
    const adminExists = await User.findOne({ email: "admin@test.com" });
    if (!adminExists) {
      const admin = new User({
        name: "Admin Test",
        email: "admin@test.com",
        password: "password123",
        role: "admin"
      });
      await admin.save();
      console.log("👤 Utilisateur admin créé: admin@test.com / password123");
    }

    // Créer un utilisateur normal par défaut
    const userExists = await User.findOne({ email: "user@test.com" });
    if (!userExists) {
      const user = new User({
        name: "User Test",
        email: "user@test.com",
        password: "password123",
        role: "user"
      });
      await user.save();
      console.log("👤 Utilisateur normal créé: user@test.com / password123");
    }

    // Routes
    app.use("/api/auth", require("./routes/authRoutes"));
    app.use("/api/meubles", require("./routes/meubleRoutes"));
    app.use("/api/locations", require("./routes/locationRoutes"));

    // Route de test
    app.get("/", (req, res) => {
      res.json({ 
        message: "API Immobilier - Serveur de test en fonctionnement",
        database: "MongoDB en mémoire",
        accounts: {
          admin: "admin@test.com / password123",
          user: "user@test.com / password123"
        }
      });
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

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`🚀 Serveur de test démarré sur le port ${PORT}`);
      console.log(`📍 URL: http://localhost:${PORT}`);
      console.log(`🔑 Comptes de test disponibles:`);
      console.log(`   Admin: admin@test.com / password123`);
      console.log(`   User:  user@test.com / password123`);
    });

  } catch (error) {
    console.error("❌ Erreur lors du démarrage:", error);
    process.exit(1);
  }
};

startServer();

