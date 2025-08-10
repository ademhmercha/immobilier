const jwt = require("jsonwebtoken");
const User = require("../models/User");
const nodemailer = require("nodemailer");

// Configuration du transporteur d'e-mails
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Fonction d'envoi d'e-mails
const sendEmail = async (to, subject, text, html) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER, // Adresse de l'expéditeur
      to, // Liste des destinataires
      subject, // Sujet de l'e-mail
      text, // Corps du texte brut
      html, // Corps du HTML
    });
    console.log(`E-mail envoyé à ${to}: ${subject}`);
  } catch (error) {
    console.error(`Erreur lors de l'envoi de l'e-mail à ${to}:`, error);
  }
};


const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "30d" });
};

const register = async (req, res) => {
  try {
    const { name, email, password, role = "user" } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Un utilisateur avec cet email existe déjà." });
    }

    const user = new User({
      name,
      email,
      password,
      role
    });

    await user.save();

    const token = generateToken(user._id);

    res.status(201).json({
      message: "Utilisateur créé avec succès.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Erreur lors de l'inscription:", error);
    res.status(500).json({ message: "Erreur serveur lors de l'inscription." });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect." });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect." });
    }

    const token = generateToken(user._id);

    res.json({
      message: "Connexion réussie.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Erreur lors de la connexion:", error);
    res.status(500).json({ message: "Erreur serveur lors de la connexion." });
  }
};

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar
      }
    });
  } catch (error) {
    console.error("Erreur lors de la récupération du profil:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone },
      { new: true, runValidators: true }
    );

    res.json({
      message: "Profil mis à jour avec succès.",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar
      }
    });

    // Envoyer un e-mail de notification
    sendEmail(
      user.email,
      "Mise à jour de votre profil",
      `Bonjour ${user.name},

Votre profil a été mis à jour avec succès.

Si vous n'êtes pas à l'origine de cette modification, veuillez nous contacter immédiatement.

Cordialement,
Votre équipe`,
      `<p>Bonjour ${user.name},</p>
<p>Votre profil a été mis à jour avec succès.</p>
<p>Si vous n'êtes pas à l'origine de cette modification, veuillez nous contacter immédiatement.</p>
<p>Cordialement,<br>Votre équipe</p>`
    );
  } catch (error) {
    console.error("Erreur lors de la mise à jour du profil:", error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validation des données
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ 
        message: "Tous les champs sont requis." 
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ 
        message: "Le nouveau mot de passe et la confirmation ne correspondent pas." 
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ 
        message: "Le nouveau mot de passe doit contenir au moins 6 caractères." 
      });
    }

    // Récupérer l'utilisateur avec le mot de passe
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "Utilisateur introuvable." });
    }

    // Vérifier l'ancien mot de passe
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ 
        message: "Le mot de passe actuel est incorrect." 
      });
    }

    // Vérifier que le nouveau mot de passe est différent de l'ancien
    const isSamePassword = await user.comparePassword(newPassword);
    if (isSamePassword) {
      return res.status(400).json({ 
        message: "Le nouveau mot de passe doit être différent du mot de passe actuel." 
      });
    }

    // Mettre à jour le mot de passe
    user.password = newPassword;
    await user.save();

    res.json({
      message: "Mot de passe modifié avec succès."
    });

    // Envoyer un e-mail de notification
    sendEmail(
      user.email,
      "Changement de mot de passe",
      `Bonjour ${user.name},

Votre mot de passe a été modifié avec succès.

Si vous n'êtes pas à l'origine de cette modification, veuillez nous contacter immédiatement.

Cordialement,
Votre équipe`,
      `<p>Bonjour ${user.name},</p>
<p>Votre mot de passe a été modifié avec succès.</p>
<p>Si vous n'êtes pas à l'origine de cette modification, veuillez nous contacter immédiatement.</p>
<p>Cordialement,<br>ImmobilierAppGroup </p>`
    );
  } catch (error) {
    console.error("Erreur lors du changement de mot de passe:", error);
    res.status(500).json({ message: "Erreur serveur lors du changement de mot de passe." });
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword
};