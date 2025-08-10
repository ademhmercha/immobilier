const Meuble = require("../models/Meuble");

const ajouterMeuble = async (req, res) => {
  try {
    const { titre, description, type, prix, adresse, latitude, longitude } = req.body;
    
    const meuble = new Meuble({
      user: req.user._id,
      titre,
      description,
      type,
      prix: parseFloat(prix),
      adresse,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      image: req.file ? req.file.filename : null
    });

    await meuble.save();
    await meuble.populate("user", "name email phone");

    res.status(201).json({
      message: "Meuble ajouté avec succès.",
      meuble
    });
  } catch (error) {
    console.error("Erreur lors de l'ajout du meuble:", error);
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
    const { q, type, prixMin, prixMax, latitude, longitude, rayon } = req.query;
    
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

    const meubles = await Meuble.find(query)
      .populate("user", "name email phone")
      .sort({ createdAt: -1 })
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
      updateData,
      { new: true, runValidators: true }
    ).populate("user", "name email phone");

    res.json({
      message: "Meuble modifié avec succès.",
      meuble
    });
  } catch (error) {
    console.error("Erreur lors de la modification du meuble:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const supprimerMeuble = async (req, res) => {
  try {
    await Meuble.findByIdAndDelete(req.params.id);
    res.json({ message: "Meuble supprimé avec succès." });
  } catch (error) {
    console.error("Erreur lors de la suppression du meuble:", error);
    res.status(500).json({ message: "Erreur serveur." });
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

