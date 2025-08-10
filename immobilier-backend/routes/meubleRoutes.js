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
const authMiddleware = require("../middleware/authMiddleware");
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
router.post("/", authMiddleware, upload.single("image"), ajouterMeuble);
router.get("/user/mes-meubles", authMiddleware, obtenirMesMeubles);

// Routes admin
router.get("/admin/all", authMiddleware, isAdmin, obtenirTousMeubles);

// Routes propriétaire ou admin
router.put("/:id", authMiddleware, isOwnerOrAdmin(Meuble), upload.single("image"), modifierMeuble);
router.delete("/:id", authMiddleware, isOwnerOrAdmin(Meuble), supprimerMeuble);

module.exports = router;

