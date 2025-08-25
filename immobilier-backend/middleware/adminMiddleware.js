const adminMiddleware = (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ message: "Accès refusé. Réservé aux administrateurs." });
    }
    if (req.user.isBanned) {
      return res.status(403).json({ message: "Compte banni. Accès refusé." });
    }
    next();
  } catch (err) {
    console.error('Erreur adminMiddleware:', err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

module.exports = adminMiddleware;
