const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');

const chatController = require('../controllers/chatController');
const authenticate = require('../middleware/authMiddleware');

// Configuration Multer pour stocker les fichiers
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage });

// Routes utilisant le controller

// Liste des utilisateurs (sauf l'utilisateur connecté)
router.get('/users', authenticate, chatController.getUsers);

// Envoyer un message (texte + image + audio)
router.post('/messages', authenticate, upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'audio', maxCount: 1 }
]), chatController.sendMessage);

// Récupérer les messages entre l'utilisateur connecté et un autre utilisateur
router.get('/messages/:userId', authenticate, chatController.getMessages);

module.exports = router;
