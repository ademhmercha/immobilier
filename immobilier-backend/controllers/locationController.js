const Location = require("../models/Location");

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
    
    const location = new Location({
      user: req.user._id,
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
      images: req.files ? req.files.map(file => file.filename) : []
    });

    await location.save();
    await location.populate("user", "name email phone");

    res.status(201).json({
      message: "Location ajoutée avec succès.",
      location
    });
  } catch (error) {
    console.error("Erreur lors de l'ajout de la location:", error);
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
      updateData,
      { new: true, runValidators: true }
    ).populate("user", "name email phone");

    res.json({
      message: "Location modifiée avec succès.",
      location
    });
  } catch (error) {
    console.error("Erreur lors de la modification de la location:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const supprimerLocation = async (req, res) => {
  try {
    await Location.findByIdAndDelete(req.params.id);
    res.json({ message: "Location supprimée avec succès." });
  } catch (error) {
    console.error("Erreur lors de la suppression de la location:", error);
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

