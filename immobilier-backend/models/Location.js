const mongoose = require("mongoose");

const locationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  titre: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  adresse: {
    type: String,
    required: true,
    trim: true
  },
  latitude: {
    type: Number,
    required: true
  },
  longitude: {
    type: Number,
    required: true
  },
  nbre_chambres: {
    type: Number,
    required: true,
    min: 0
  },
  nbre_salle_deau: {
    type: Number,
    required: true,
    min: 0
  },
  prix: {
    type: Number,
    required: true,
    min: 0
  },
  images: [{
    type: String
  }],
  disponible: {
    type: Boolean,
    default: true
  },
  vues: {
    type: Number,
    default: 0
  },
  type_location: {
    type: String,
    enum: ["Appartement", "Maison", "Studio", "Villa", "Autre"],
    default: "Appartement"
  },
  surface: {
    type: Number,
    min: 0
  },
  meuble: {
    type: Boolean,
    default: false
  },
  animaux_acceptes: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index pour la recherche géographique
locationSchema.index({ latitude: 1, longitude: 1 });

// Index pour la recherche textuelle
locationSchema.index({ titre: "text", description: "text", adresse: "text" });

// Index pour les filtres de recherche
locationSchema.index({ prix: 1, nbre_chambres: 1, disponible: 1 });

module.exports = mongoose.model("Location", locationSchema);

