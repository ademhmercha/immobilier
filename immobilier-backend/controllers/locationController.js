const Location = require("../models/Location");
const { getIO } = require("../socket");
const { logActivity } = require("../utils/logger");

const ajouterLocation = async (req, res) => {
  try {
    const { 
      titre, 
      description, 
      adresse, 
      latitude, 
      longitude, 
      nbre_chambres, 
      nbre_salle_deau, 
      prix,
      type_location,
      surface,
      meuble,
      animaux_acceptes
    } = req.body;

    // Normalisation du type_location (support EN/FR)
    const typeMap = {
      Apartment: 'Appartement', apartment: 'Appartement',
      House: 'Maison', house: 'Maison',
      Studio: 'Studio', studio: 'Studio',
      Villa: 'Villa', villa: 'Villa',
      Other: 'Autre', other: 'Autre',
    };
    const allowedTypes = ["Appartement", "Maison", "Studio", "Villa", "Autre"];
    const typeLocNorm = typeMap[type_location] || type_location || 'Appartement';
    if (!allowedTypes.includes(typeLocNorm)) {
      return res.status(400).json({
        message: "Type de location invalide.",
        details: { recu: type_location, accepte: allowedTypes }
      });
    }

    // Parsing et validations simples côté contrôleur pour éviter NaN
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    const chambres = parseInt(nbre_chambres);
    const salles = parseInt(nbre_salle_deau);
    const prixNum = parseFloat(prix);
    const surfaceNum = surface ? parseFloat(surface) : undefined;

    const invalids = [];
    if (Number.isNaN(lat)) invalids.push('latitude');
    if (Number.isNaN(lng)) invalids.push('longitude');
    if (Number.isNaN(chambres)) invalids.push('nbre_chambres');
    if (Number.isNaN(salles)) invalids.push('nbre_salle_deau');
    if (Number.isNaN(prixNum)) invalids.push('prix');
    if (surface !== undefined && surface !== null && surface !== '' && Number.isNaN(surfaceNum)) invalids.push('surface');
    if (invalids.length) {
      return res.status(400).json({ message: 'Champs numériques invalides', details: invalids });
    }

    const location = new Location({
      user: req.user._id,
      titre,
      description,
      adresse,
      latitude: lat,
      longitude: lng,
      nbre_chambres: chambres,
      nbre_salle_deau: salles,
      prix: prixNum,
      type_location: typeLocNorm,
      surface: surfaceNum,
      meuble: meuble === "true" || meuble === true,
      animaux_acceptes: animaux_acceptes === "true" || animaux_acceptes === true,
      images: req.files ? req.files.map(file => file.filename) : []
    });

    await location.save();
    await location.populate("user", "name email phone");
    
    // Journalisation de l'ajout de la location
    await logActivity({
      userId: req.user._id,
      action: 'LOCATION_CREATE',
      req,
      details: {
        locationId: location._id,
        titre: location.titre,
        type: location.type_location,
        prix: location.prix,
        createdBy: req.user._id
      }
    });

    // Sauvegarder une notification persistante
    try {
      const Notification = require("../models/Notification");
      await Notification.create({
        kind: 'location',
        refId: location._id,
        titre: location.titre,
      });
    } catch (e) {
      console.error('Erreur en sauvegardant la notification (location):', e);
    }

    // Émettre un événement temps réel pour notifier tous les clients
    try {
      const io = getIO();
      io.emit('announcement:new', {
        kind: 'location',
        id: location._id,
        titre: location.titre,
        createdAt: location.createdAt
      });
    } catch (e) {
      // socket non initialisé (ex: tests) -> ignorer
    }

    res.status(201).json({
      message: "Location ajoutée avec succès.",
      location
    });
  } catch (error) {
    console.error("Erreur lors de l'ajout de la location:", error);
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Données invalides', erreurs: error.errors });
    }
    res.status(500).json({ message: "Erreur serveur lors de l'ajout de la location." });
  }
};

const obtenirLocations = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const locations = await Location.find({ disponible: true })
      .populate("user", "name email phone")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Location.countDocuments({ disponible: true });

    res.json({
      locations,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des locations:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const obtenirMesLocations = async (req, res) => {
  try {
    const locations = await Location.find({ user: req.user._id })
      .populate("user", "name email phone")
      .sort({ createdAt: -1 });

    res.json({ locations });
  } catch (error) {
    console.error("Erreur lors de la récupération des locations:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const obtenirToutesLocations = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const locations = await Location.find()
      .populate("user", "name email phone")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Location.countDocuments();

    res.json({
      locations,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des locations:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const rechercherLocations = async (req, res) => {
  try {
    const { 
      q, 
      prixMin, 
      prixMax, 
      nbre_chambres_min,
      nbre_chambres_max,
      type_location,
      meuble,
      animaux_acceptes,
      latitude, 
      longitude, 
      rayon 
    } = req.query;
    
    let query = { disponible: true };

    if (q) {
      query.$text = { $search: q };
    }

    if (prixMin || prixMax) {
      query.prix = {};
      if (prixMin) query.prix.$gte = parseFloat(prixMin);
      if (prixMax) query.prix.$lte = parseFloat(prixMax);
    }

    if (nbre_chambres_min || nbre_chambres_max) {
      query.nbre_chambres = {};
      if (nbre_chambres_min) query.nbre_chambres.$gte = parseInt(nbre_chambres_min);
      if (nbre_chambres_max) query.nbre_chambres.$lte = parseInt(nbre_chambres_max);
    }

    if (type_location && type_location !== "Tous") {
      query.type_location = type_location;
    }

    if (meuble !== undefined) {
      query.meuble = meuble === "true";
    }

    if (animaux_acceptes !== undefined) {
      query.animaux_acceptes = animaux_acceptes === "true";
    }

    if (latitude && longitude && rayon) {
      const lat = parseFloat(latitude);
      const lng = parseFloat(longitude);
      const radius = parseFloat(rayon) / 111.32; // Conversion km en degrés

      query.latitude = { $gte: lat - radius, $lte: lat + radius };
      query.longitude = { $gte: lng - radius, $lte: lng + radius };
    }

    const locations = await Location.find(query)
      .populate("user", "name email phone")
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ locations });
  } catch (error) {
    console.error("Erreur lors de la recherche:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const obtenirLocation = async (req, res) => {
  try {
    const location = await Location.findById(req.params.id)
      .populate("user", "name email phone");

    if (!location) {
      return res.status(404).json({ message: "Location introuvable." });
    }

    location.vues += 1;
    await location.save();

    res.json({ location });
  } catch (error) {
    console.error("Erreur lors de la récupération de la location:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const modifierLocation = async (req, res) => {
  try {
    const { 
      titre, 
      description, 
      adresse, 
      latitude, 
      longitude, 
      nbre_chambres, 
      nbre_salle_deau, 
      prix,
      type_location,
      surface,
      meuble,
      animaux_acceptes,
      disponible
    } = req.body;
    
    // Récupérer l'ancienne location pour le journal
    const oldLocation = await Location.findById(req.params.id);
    if (!oldLocation) {
      return res.status(404).json({ message: "Location introuvable." });
    }
    
    const updateData = {
      titre,
      description,
      adresse,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      nbre_chambres: parseInt(nbre_chambres),
      nbre_salle_deau: parseInt(nbre_salle_deau),
      prix: parseFloat(prix),
      type_location: type_location || "Appartement",
      surface: surface ? parseFloat(surface) : undefined,
      meuble: meuble === "true" || meuble === true,
      animaux_acceptes: animaux_acceptes === "true" || animaux_acceptes === true,
      disponible: disponible !== undefined ? disponible : true
    };

    if (req.files && req.files.length > 0) {
      updateData.images = req.files.map(file => file.filename);
    }

    const location = await Location.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate("user", "name email phone");
    
    // Journalisation de la modification de la location
    await logActivity({
      userId: req.user._id,
      action: 'LOCATION_UPDATE',
      req,
      details: {
        locationId: location._id,
        titre: {
          from: oldLocation.titre,
          to: location.titre
        },
        type: {
          from: oldLocation.type_location,
          to: location.type_location
        },
        prix: {
          from: oldLocation.prix,
          to: location.prix
        },
        updatedBy: req.user._id
      }
    });

    res.json({
      message: "Location modifiée avec succès.",
      location
    });
  } catch (error) {
    console.error("Erreur lors de la modification de la location:", error);
    
    // Journalisation de l'erreur
    try {
      await logActivity({
        userId: req.user?._id,
        action: 'LOCATION_UPDATE_ERROR',
        req,
        details: {
          error: error.message,
          locationId: req.params.id,
          titre: req.body.titre
        },
        status: 'ERROR'
      });
    } catch (logErr) {
      console.error('Erreur lors de la journalisation de l\'erreur de modification de location:', logErr);
    }
    
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Données invalides', erreurs: error.errors });
    }
    res.status(500).json({ message: "Erreur serveur lors de la modification de la location." });
  }
};

const supprimerLocation = async (req, res) => {
  try {
    const location = await Location.findById(req.params.id);
    if (!location) {
      return res.status(404).json({ message: "Location non trouvée." });
    }

    await Location.findByIdAndDelete(req.params.id);
    
    // Log the deletion activity
    await logActivity({
      userId: req.user._id,
      action: 'LOCATION_DELETE',
      req,
      details: {
        locationId: location._id,
        titre: location.titre,
        deletedBy: req.user.role,
        deletedAt: new Date()
      }
    });

    res.json({ message: "Location supprimée avec succès." });
  } catch (error) {
    console.error("Erreur lors de la suppression de la location:", error);
    
    // Log the error activity
    await logActivity({
      userId: req.user._id,
      action: 'LOCATION_DELETE',
      req,
      details: {
        error: error.message,
        locationId: req.params.id
      },
      status: 'ERROR'
    });
    
    res.status(500).json({ message: "Erreur serveur." });
  }
};

module.exports = {
  ajouterLocation,
  obtenirLocations,
  obtenirMesLocations,
  obtenirToutesLocations,
  rechercherLocations,
  obtenirLocation,
  modifierLocation,
  supprimerLocation
};

