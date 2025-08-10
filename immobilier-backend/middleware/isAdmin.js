const isAdmin = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Utilisateur non authentifié." });
    }

    if (req.user.role !== "admin") {
      return res.status(403).json({ 
        message: "Accès refusé. Droits administrateur requis." 
      });
    }

    next();
  } catch (error) {
    console.error("Erreur de vérification admin:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

module.exports = isAdmin;

