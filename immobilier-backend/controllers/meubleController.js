const Meuble = require("../models/Meuble");
const { getIO } = require("../socket");
const { logActivity } = require("../utils/logger");

const ajouterMeuble = async (req, res) => {
  try {
    const { titre, description, type, prix, adresse, latitude, longitude } = req.body;

    // Normalisation du type (support EN/FR)
    const typeMap = {
      Bed: 'Lit',
      bed: 'Lit',
      Chair: 'Chaise',
      chair: 'Chaise',
      Table: 'Table',
      table: 'Table',
      Sofa: 'Canapé',
      sofa: 'Canapé',
      Couch: 'Canapé',
      couch: 'Canapé',
      Wardrobe: 'Armoire',
      wardrobe: 'Armoire',
      Other: 'Autre',
      other: 'Autre',
    };
    const allowedTypes = ["Chaise", "Table", "Canapé", "Lit", "Armoire", "Autre"];
    const typeNormalise = typeMap[type] || type;
    if (!allowedTypes.includes(typeNormalise)) {
      return res.status(400).json({
        message: "Type de meuble invalide.",
        details: {
          recu: type,
          accepte: allowedTypes
        }
      });
    }
    
    const meuble = new Meuble({
      user: req.user._id,
      titre,
      description,
      type: typeNormalise,
      prix: parseFloat(prix),
      adresse,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      image: req.file ? req.file.filename : null
    });

    await meuble.save();
    await meuble.populate("user", "name email phone");
    
    // Journalisation de l'ajout du meuble
    await logActivity({
      userId: req.user._id,
      action: 'FURNITURE_CREATE',
      req,
      details: {
        meubleId: meuble._id,
        titre: meuble.titre,
        type: meuble.type,
        prix: meuble.prix,
        createdBy: req.user._id
      }
    });
    
    // Sauvegarder une notification persistante
    try {
      const Notification = require("../models/Notification");
      await Notification.create({
        kind: 'meuble',
        refId: meuble._id,
        titre: meuble.titre,
      });
    } catch (e) {
      console.error('Erreur en sauvegardant la notification (meuble):', e);
    }

    // Émettre un événement temps réel pour notifier tous les clients
    try {
      const io = getIO();
      io.emit('announcement:new', {
        kind: 'meuble',
        id: meuble._id,
        titre: meuble.titre,
        createdAt: meuble.createdAt
      });
    } catch (e) {
      // socket non initialisé (ex: tests) -> ignorer
    }

    res.status(201).json({
      message: "Meuble ajouté avec succès.",
      meuble
    });
  } catch (error) {
    console.error("Erreur lors de l'ajout du meuble:", error);
    
    // Journalisation de l'erreur
    try {
      await logActivity({
        userId: req.user?._id,
        action: 'FURNITURE_CREATE_ERROR',
        req,
        details: {
          error: error.message,
          titre: req.body.titre,
          type: req.body.type
        },
        status: 'ERROR'
      });
    } catch (logErr) {
      console.error('Erreur lors de la journalisation de l\'erreur d\'ajout de meuble:', logErr);
    }
    
    // Gestion des erreurs de validation Mongoose en 400
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: "Données invalides", erreurs: error.errors });
    }
    res.status(500).json({ message: "Erreur serveur lors de l'ajout du meuble." });
  }
};

const obtenirMeubles = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const meubles = await Meuble.find({ disponible: true })
      .populate("user", "name email phone")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Meuble.countDocuments({ disponible: true });

    res.json({
      meubles,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des meubles:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const obtenirMesMeubles = async (req, res) => {
  try {
    const meubles = await Meuble.find({ user: req.user._id })
      .populate("user", "name email phone")
      .sort({ createdAt: -1 });

    res.json({ meubles });
  } catch (error) {
    console.error("Erreur lors de la récupération des meubles:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const obtenirTousMeubles = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const meubles = await Meuble.find()
      .populate("user", "name email phone")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Meuble.countDocuments();

    res.json({
      meubles,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des meubles:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const rechercherMeubles = async (req, res) => {
  try {
    const { q, type, prixMin, prixMax, latitude, longitude, rayon, sortByViews } = req.query;
    
    let query = { disponible: true };

    if (q) {
      query.$text = { $search: q };
    }

    if (type && type !== "Tous") {
      query.type = type;
    }

    if (prixMin || prixMax) {
      query.prix = {};
      if (prixMin) query.prix.$gte = parseFloat(prixMin);
      if (prixMax) query.prix.$lte = parseFloat(prixMax);
    }

    if (latitude && longitude && rayon) {
      const lat = parseFloat(latitude);
      const lng = parseFloat(longitude);
      const radius = parseFloat(rayon) / 111.32; 

      query.latitude = { $gte: lat - radius, $lte: lat + radius };
      query.longitude = { $gte: lng - radius, $lte: lng + radius };
    }

    let sortOptions = { createdAt: -1 };
    if (sortByViews === 'desc') {
      sortOptions = { vues: -1 };
    }

    const meubles = await Meuble.find(query)
      .populate("user", "name email phone")
      .sort(sortOptions)
      .limit(50);

    res.json({ meubles });
  } catch (error) {
    console.error("Erreur lors de la recherche:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const obtenirMeuble = async (req, res) => {
  try {
    const meuble = await Meuble.findById(req.params.id)
      .populate("user", "name email phone");

    if (!meuble) {
      return res.status(404).json({ message: "Meuble introuvable." });
    }

    meuble.vues += 1;
    await meuble.save();

    res.json({ meuble });
  } catch (error) {
    console.error("Erreur lors de la récupération du meuble:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const modifierMeuble = async (req, res) => {
  try {
    const { titre, description, type, prix, adresse, latitude, longitude, disponible } = req.body;
    
    // Récupérer l'ancien meuble pour le journal
    const oldMeuble = await Meuble.findById(req.params.id);
    if (!oldMeuble) {
      return res.status(404).json({ message: "Meuble introuvable." });
    }
    
    const updateData = {
      titre,
      description,
      type,
      prix: parseFloat(prix),
      adresse,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      disponible: disponible !== undefined ? disponible : true
    };

    if (req.file) {
      updateData.image = req.file.filename;
    }

    const meuble = await Meuble.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate("user", "name email phone");

    // Journalisation de la modification du meuble
    await logActivity({
      userId: req.user._id,
      action: 'FURNITURE_UPDATE',
      req,
      details: {
        meubleId: meuble._id,
        titre: {
          from: oldMeuble.titre,
          to: meuble.titre
        },
        type: {
          from: oldMeuble.type,
          to: meuble.type
        },
        prix: {
          from: oldMeuble.prix,
          to: meuble.prix
        },
        updatedBy: req.user._id
      }
    });

    res.json({
      message: "Meuble modifié avec succès.",
      meuble
    });
  } catch (error) {
    console.error("Erreur lors de la modification du meuble:", error);
    
    // Journalisation de l'erreur
    try {
      await logActivity({
        userId: req.user?._id,
        action: 'FURNITURE_UPDATE_ERROR',
        req,
        details: {
          error: error.message,
          meubleId: req.params.id,
          titre: req.body.titre
        },
        status: 'ERROR'
      });
    } catch (logErr) {
      console.error('Erreur lors de la journalisation de l\'erreur de modification de meuble:', logErr);
    }
    
    res.status(500).json({ message: "Erreur serveur lors de la modification du meuble." });
  }
};

const supprimerMeuble = async (req, res) => {
  try {
    const meuble = await Meuble.findById(req.params.id);
    if (!meuble) {
      return res.status(404).json({ message: "Meuble non trouvé." });
    }
    
    // Vérifier que l'utilisateur est le propriétaire ou un admin
    if (meuble.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: "Non autorisé." });
    }
    
    await Meuble.findByIdAndDelete(req.params.id);
    
    // Journalisation de la suppression du meuble
    await logActivity({
      userId: req.user._id,
      action: 'FURNITURE_DELETE',
      req,
      details: {
        meubleId: meuble._id,
        titre: meuble.titre,
        type: meuble.type,
        deletedBy: req.user.role,
        deletedAt: new Date()
      }
    });

    res.json({ message: "Meuble supprimé avec succès." });
  } catch (error) {
    console.error("Erreur lors de la suppression du meuble:", error);
    
    // Journalisation de l'erreur
    try {
      await logActivity({
        userId: req.user?._id,
        action: 'FURNITURE_DELETE_ERROR',
        req,
        details: {
          error: error.message,
          meubleId: req.params.id
        },
        status: 'ERROR'
      });
    } catch (logErr) {
      console.error('Erreur lors de la journalisation de l\'erreur de suppression de meuble:', logErr);
    }
    
    res.status(500).json({ message: "Erreur serveur lors de la suppression du meuble." });
  }
};

module.exports = {
  ajouterMeuble,
  obtenirMeubles,
  obtenirMesMeubles,
  obtenirTousMeubles,
  rechercherMeubles,
  obtenirMeuble,
  modifierMeuble,
  supprimerMeuble
};

