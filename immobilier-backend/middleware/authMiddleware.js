const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    console.log('=== Middleware protect appelé ===');
    console.log('URL:', req.originalUrl);
    console.log('Méthode:', req.method);
    
    const token = req.header("Authorization")?.replace("Bearer ", "");
    console.log('Token reçu:', token ? 'Présent' : 'Manquant');
    
    if (!token) {
      console.log('Erreur: Token manquant');
      return res.status(401).json({ message: "Accès refusé. Token manquant." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select("-password");
    
    if (!user) {
      return res.status(401).json({ message: "Token invalide. Utilisateur introuvable." });
    }

    if (user.isBanned) {
      return res.status(403).json({ message: "Compte banni. Accès refusé." });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Erreur d'authentification:", error);
    res.status(401).json({ message: "Token invalide." });
  }
};

module.exports = {
  protect,
  authMiddleware: protect // Pour la rétrocompatibilité
};

