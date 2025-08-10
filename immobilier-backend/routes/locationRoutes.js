const express = require("express");
const {
  ajouterLocation,
  obtenirLocations,
  obtenirMesLocations,
  obtenirToutesLocations,
  rechercherLocations,
  obtenirLocation,
  modifierLocation,
  supprimerLocation
} = require("../controllers/locationController");
const authMiddleware = require("../middleware/authMiddleware");
const isAdmin = require("../middleware/isAdmin");
const isOwnerOrAdmin = require("../middleware/isOwnerOrAdmin");
const upload = require("../middleware/upload");
const Location = require("../models/Location");

const router = express.Router();

// Routes publiques
router.get("/", obtenirLocations);
router.get("/recherche", rechercherLocations);
router.get("/:id", obtenirLocation);

// Routes protégées (utilisateur connecté)
router.post("/", authMiddleware, upload.array("images", 5), ajouterLocation);
router.get("/user/mes-locations", authMiddleware, obtenirMesLocations);

// Routes admin
router.get("/admin/all", authMiddleware, isAdmin, obtenirToutesLocations);

// Routes propriétaire ou admin
router.put("/:id", authMiddleware, isOwnerOrAdmin(Location), upload.array("images", 5), modifierLocation);
router.delete("/:id", authMiddleware, isOwnerOrAdmin(Location), supprimerLocation);

module.exports = router;

