const isOwnerOrAdmin = (Model) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Utilisateur non authentifié." });
      }

      const resourceId = req.params.id;
      const resource = await Model.findById(resourceId);

      if (!resource) {
        return res.status(404).json({ message: "Ressource introuvable." });
      }

      // Vérifier si l'utilisateur est admin ou propriétaire
      const isOwner = resource.user.toString() === req.user._id.toString();
      const isAdmin = req.user.role === "admin";

      if (!isOwner && !isAdmin) {
        return res.status(403).json({ 
          message: "Accès refusé. Vous n'êtes pas autorisé à modifier cette ressource." 
        });
      }

      req.resource = resource;
      next();
    } catch (error) {
      console.error("Erreur de vérification propriétaire/admin:", error);
      res.status(500).json({ message: "Erreur serveur." });
    }
  };
};

module.exports = isOwnerOrAdmin;

