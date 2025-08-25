const User = require('../models/User');
const nodemailer = require('nodemailer');
const { logActivity } = require('../utils/logger');

// Reuse mail transport like in authController
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendEmail = async (to, subject, text, html) => {
  await transporter.sendMail({ from: process.env.EMAIL_USER, to, subject, text, html });
};

const listUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, q = '', isBanned } = req.query;
    const query = {};
    if (q) {
      query.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } }
      ];
    }
    if (typeof isBanned !== 'undefined') {
      // Accept "true"/"false" strings
      query.isBanned = String(isBanned).toLowerCase() === 'true';
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [items, total] = await Promise.all([
      User.find(query).select('-password').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      User.countDocuments(query)
    ]);

    res.json({ items, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error('listUsers error:', err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

const randomPassword = (len = 10) => {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+';
  let pwd = '';
  for (let i = 0; i < len; i++) pwd += chars[Math.floor(Math.random() * chars.length)];
  return pwd;
};

const createUser = async (req, res) => {
  try {
    const { name, email, role = 'user', phone } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email déjà utilisé.' });

    const tempPassword = randomPassword(12);
    const user = new User({ name, email, password: tempPassword, role, phone });
    await user.save();

    // Log de la création d'utilisateur par l'admin
    await logActivity({
      userId: req.user._id,
      action: 'ADMIN_USER_CREATE',
      req,
      details: {
        createdUserId: user._id,
        email: user.email,
        role: user.role,
        createdBy: req.user._id
      }
    });

    // Send temp password by email
    const subject = 'Votre compte a été créé';
    const text = `Bonjour ${name},\n\nUn compte a été créé pour vous.\nEmail: ${email}\nMot de passe temporaire: ${tempPassword}\n\nMerci de vous connecter et de changer votre mot de passe.`;
    const html = `<p>Bonjour ${name},</p><p>Un compte a été créé pour vous.</p><p><b>Email:</b> ${email}<br/><b>Mot de passe temporaire:</b> ${tempPassword}</p><p>Merci de vous connecter et de changer votre mot de passe.</p>`;
    try { await sendEmail(email, subject, text, html); } catch (e) { console.error('Email error:', e); }

    res.status(201).json({
      message: 'Utilisateur créé avec succès et e-mail envoyé.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        isBanned: user.isBanned,
        createdAt: user.createdAt
      }
    });
  } catch (err) {
    console.error('createUser error:', err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

const updateRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Rôle invalide.' });
    }
    const user = await User.findByIdAndUpdate(id, { role }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable.' });
    
    // Log du changement de rôle
    await logActivity({
      userId: req.user._id,
      action: 'USER_ROLE_UPDATE',
      req,
      details: {
        targetUserId: user._id,
        targetUserEmail: user.email,
        newRole: role,
        changedBy: req.user._id
      }
    });
    res.json({
      message: 'Rôle mis à jour.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        isBanned: user.isBanned,
        createdAt: user.createdAt
      }
    });
  } catch (err) {
    console.error('updateRole error:', err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

const toggleBan = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'Utilisateur introuvable.' });
    
    const wasBanned = user.isBanned;
    user.isBanned = !wasBanned;
    
    if (user.isBanned) {
      // En cas de bannissement, on enregistre la raison et la date
      user.banReason = reason || 'Raison non spécifiée';
      user.banDate = new Date();
    } else {
      // En cas de débannissement, on nettoie les informations de bannissement
      user.banReason = undefined;
      user.banDate = undefined;
    }
    
    await user.save();
    
    // Journalisation de l'action
    const actionType = user.isBanned ? 'USER_BANNED' : 'USER_UNBANNED';
    await logActivity({
      userId: req.user._id,
      action: actionType,
      req,
      details: {
        targetUserId: user._id,
        targetUserEmail: user.email,
        action: user.isBanned ? 'Bannissement' : 'Débannissement',
        reason: user.isBanned ? reason : 'Aucune raison spécifiée',
        performedBy: req.user._id,
        performedByEmail: req.user.email,
        banDate: user.banDate,
        banReason: user.banReason
      }
    });
    
    // Envoi d'un email à l'utilisateur concerné
    if (process.env.NODE_ENV === 'production') {
      try {
        const subject = user.isBanned 
          ? 'Votre compte a été suspendu' 
          : 'Votre compte a été réactivé';
        
        const text = user.isBanned
          ? `Bonjour ${user.name || ''},\n\n` +
            `Votre compte a été suspendu pour la raison suivante : ${reason || 'Raison non spécifiée'}.\n` +
            `Si vous pensez qu'il s'agit d'une erreur, veuillez contacter l'administration.\n\n` +
            `Cordialement,\nL'équipe d'administration`
          : `Bonjour ${user.name || ''},\n\n` +
            `Votre compte a été réactivé avec succès. Vous pouvez à nouveau vous connecter.\n\n` +
            `Cordialement,\nL'équipe d'administration`;
        
        await sendEmail(user.email, subject, text, text.replace(/\n/g, '<br>'));
      } catch (emailError) {
        console.error('Erreur lors de l\'envoi de l\'email de notification:', emailError);
      }
    }
    
    res.json({
      message: user.isBanned ? 'Utilisateur banni avec succès.' : 'Utilisateur débanni avec succès.',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        isBanned: user.isBanned,
        banReason: user.banReason,
        banDate: user.banDate,
        createdAt: user.createdAt
      }
    });
  } catch (err) {
    console.error('toggleBan error:', err);
    res.status(500).json({ message: 'Erreur serveur lors de la mise à jour du statut de bannissement.' });
  }
};

module.exports = { listUsers, createUser, updateRole, toggleBan };
