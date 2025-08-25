const jwt = require("jsonwebtoken");
const User = require("../models/User");
const nodemailer = require("nodemailer");
const { logActivity } = require("../utils/logger");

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

const crypto = require('crypto');

// Fonction pour générer un token de réinitialisation
const generateResetToken = () => {
  return crypto.randomBytes(20).toString('hex');
};

// Demande de réinitialisation de mot de passe
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    
    // Vérifier si l'utilisateur existe
    const user = await User.findOne({ email });
    if (!user) {
      // Pour des raisons de sécurité, on ne révèle pas si l'email existe ou non
      return res.status(200).json({ 
        message: "Si un compte avec cet email existe, un lien de réinitialisation a été envoyé." 
      });
    }

    // Générer un token et définir une date d'expiration (1 heure)
    const resetToken = generateResetToken();
    const resetExpires = Date.now() + 3600000; // 1 heure

    // Mettre à jour l'utilisateur avec le token et la date d'expiration
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = new Date(resetExpires);
    await user.save();

    // Créer l'URL de réinitialisation
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

    // Envoyer l'email
    const emailSubject = 'Réinitialisation de votre mot de passe';
    const emailText = `Vous avez demandé la réinitialisation de votre mot de passe.\n\n` +
      `Veuillez cliquer sur le lien suivant ou copier/coller dans votre navigateur pour compléter la réinitialisation :\n\n` +
      `${resetUrl}\n\n` +
      `Si vous n'avez pas demandé cette réinitialisation, veuillez ignorer cet email.`;

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2c3e50;">Réinitialisation de votre mot de passe</h2>
        <p>Bonjour ${user.name},</p>
        <p>Vous avez demandé la réinitialisation de votre mot de passe.</p>
        <p>Veuillez cliquer sur le bouton ci-dessous pour définir un nouveau mot de passe :</p>
        <p style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background-color: #3498db; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; font-weight: bold;">
            Réinitialiser mon mot de passe
          </a>
        </p>
        <p>Ou copiez-collez ce lien dans votre navigateur :</p>
        <p style="word-break: break-all; color: #3498db;">${resetUrl}</p>
        <p>Ce lien expirera dans 1 heure.</p>
        <p>Si vous n'avez pas demandé cette réinitialisation, veuillez ignorer cet email.</p>
        <p>Cordialement,<br>L'équipe Immobilier</p>
      </div>
    `;

    await sendEmail(user.email, emailSubject, emailText, emailHtml);

    // Journalisation de la demande de réinitialisation
    await logActivity({
      userId: user._id,
      action: 'PASSWORD_RESET_REQUEST',
      req,
      details: {
        email: user.email,
        resetToken: resetToken,
        resetExpires: resetExpires
      },
      status: 'SUCCESS'
    });

    res.status(200).json({ 
      message: "Si un compte avec cet email existe, un lien de réinitialisation a été envoyé." 
    });
  } catch (error) {
    console.error("Erreur lors de la demande de réinitialisation:", error);
    
    // Journalisation de l'erreur
    await logActivity({
      action: 'PASSWORD_RESET_REQUEST',
      req,
      details: {
        email: req.body.email,
        error: error.message
      },
      status: 'ERROR'
    });
    
    res.status(500).json({ 
      message: "Une erreur est survenue lors de la demande de réinitialisation." 
    });
  }
};

// Réinitialisation du mot de passe
// Vérifier la validité d'un token de réinitialisation
const checkResetToken = async (req, res) => {
  try {
    const { token } = req.params;
    
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ 
        valid: false,
        message: "Le lien de réinitialisation est invalide ou a expiré." 
      });
    }

    res.status(200).json({ valid: true });
  } catch (error) {
    console.error("Erreur lors de la vérification du token:", error);
    res.status(500).json({ 
      valid: false,
      message: "Une erreur est survenue lors de la vérification du lien." 
    });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    // Trouver l'utilisateur avec le token valide et non expiré
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ 
        message: "Le lien de réinitialisation est invalide ou a expiré." 
      });
    }

    // Mettre à jour le mot de passe
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    
    // Sauvegarder l'utilisateur (le middleware de hachage se chargera de hacher le mot de passe)
    await user.save();

    // Journalisation de la réinitialisation réussie
    await logActivity({
      userId: user._id,
      action: 'PASSWORD_RESET_SUCCESS',
      req,
      details: {
        email: user.email,
        resetToken: token
      },
      status: 'SUCCESS'
    });

    // Envoyer un email de confirmation
    const emailSubject = 'Votre mot de passe a été réinitialisé';
    const emailText = `Votre mot de passe a été réinitialisé avec succès.\n\n` +
      `Si vous n'êtes pas à l'origine de cette action, veuillez nous contacter immédiatement.`;

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2c3e50;">Mot de passe réinitialisé avec succès</h2>
        <p>Bonjour ${user.name},</p>
        <p>Votre mot de passe a été réinitialisé avec succès.</p>
        <p>Si vous n'êtes pas à l'origine de cette action, veuillez nous contacter immédiatement.</p>
        <p>Cordialement,<br>L'équipe Immobilier</p>
      </div>
    `;

    await sendEmail(user.email, emailSubject, emailText, emailHtml);

    res.status(200).json({ 
      message: "Votre mot de passe a été réinitialisé avec succès." 
    });
  } catch (error) {
    console.error("Erreur lors de la réinitialisation du mot de passe:", error);
    
    // Journalisation de l'erreur
    await logActivity({
      action: 'PASSWORD_RESET_FAILED',
      req,
      details: {
        token: req.params.token,
        error: error.message
      },
      status: 'ERROR'
    });
    
    res.status(500).json({ 
      message: "Une erreur est survenue lors de la réinitialisation du mot de passe." 
    });
  }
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

    // Log de la création de l'utilisateur
    await logActivity({
      userId: user._id,
      action: 'USER_REGISTER',
      req,
      details: {
        userId: user._id,
        email: user.email,
        role: user.role
      }
    });

    const token = generateToken(user._id);

    res.status(201).json({
      message: "Utilisateur créé avec succès.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isBanned: user.isBanned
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
      // Journalisation de la tentative de connexion avec email inconnu
      await logActivity({
        action: 'LOGIN_ATTEMPT_FAILED',
        req,
        details: {
          reason: 'Email inconnu',
          email: email
        },
        status: 'ERROR'
      });
      
      return res.status(401).json({ message: "Email ou mot de passe incorrect." });
    }

    if (user.isBanned) {
      // Journalisation de la tentative de connexion avec un compte banni
      await logActivity({
        userId: user._id,
        action: 'LOGIN_ATTEMPT_BANNED',
        req,
        details: {
          reason: 'Compte banni',
          email: user.email,
          banReason: user.banReason || 'Non spécifié'
        },
        status: 'WARNING'
      });
      
      return res.status(403).json({ message: "Votre compte est banni. Contactez l'administrateur." });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      // Journalisation de la tentative de connexion échouée (mot de passe incorrect)
      await logActivity({
        userId: user._id,
        action: 'LOGIN_ATTEMPT_FAILED',
        req,
        details: {
          reason: 'Mot de passe incorrect',
          email: email
        },
        status: 'ERROR'
      });
      
      return res.status(401).json({ message: "Email ou mot de passe incorrect." });
    }

    // Journalisation de la connexion réussie
    await logActivity({
      userId: user._id,
      action: 'LOGIN_SUCCESS',
      req,
      details: {
        email: user.email,
        role: user.role,
        userAgent: req.headers['user-agent']
      }
    });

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
  forgotPassword,
  resetPassword,
  checkResetToken,
  updateProfile,
  changePassword
};