const mongoose = require("mongoose");

const meubleSchema = new mongoose.Schema({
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
  type: {
    type: String,
    required: true,
    enum: ["Chaise", "Table", "Canapé", "Lit", "Armoire", "Autre"]
  },
  prix: {
    type: Number,
    required: true,
    min: 0
  },
  image: {
    type: String,
    default: null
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
  disponible: {
    type: Boolean,
    default: true
  },
  vues: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index pour la recherche géographique
meubleSchema.index({ latitude: 1, longitude: 1 });

// Index pour la recherche textuelle
meubleSchema.index({ titre: "text", description: "text" });

module.exports = mongoose.model("Meuble", meubleSchema);

