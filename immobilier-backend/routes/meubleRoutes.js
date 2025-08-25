const express = require("express");
const {
  ajouterMeuble,
  obtenirMeubles,
  obtenirMesMeubles,
  obtenirTousMeubles,
  rechercherMeubles,
  obtenirMeuble,
  modifierMeuble,
  supprimerMeuble
} = require("../controllers/meubleController");
const { protect } = require("../middleware/authMiddleware");
const isAdmin = require("../middleware/isAdmin");
const isOwnerOrAdmin = require("../middleware/isOwnerOrAdmin");
const upload = require("../middleware/upload");
const Meuble = require("../models/Meuble");

const router = express.Router();

// Routes publiques
router.get("/", obtenirMeubles);
router.get("/recherche", rechercherMeubles);
router.get("/:id", obtenirMeuble);

// Routes protégées (utilisateur connecté)
router.post("/", protect, upload.single("image"), ajouterMeuble);
router.get("/user/mes-meubles", protect, obtenirMesMeubles);

// Routes admin
router.get("/admin/all", protect, isAdmin, obtenirTousMeubles);

// Routes propriétaire ou admin
router.put("/:id", protect, isOwnerOrAdmin(Meuble), upload.single("image"), modifierMeuble);
router.delete("/:id", protect, isOwnerOrAdmin(Meuble), supprimerMeuble);

module.exports = router;

