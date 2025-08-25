const User = require('../models/User');
const BanReport = require('../models/BanReport');
const { logActivity } = require('../utils/logger');
const nodemailer = require('nodemailer');

// Configuration du transporteur d'emails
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

// Public: submit a ban appeal report
const submitReport = async (req, res) => {
  try {
    const { email, reason } = req.body;
    if (!email || !reason) return res.status(400).json({ message: 'Email et raison sont requis.' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable." });
    if (!user.isBanned) return res.status(400).json({ message: "Ce compte n'est pas banni." });

    const existingPending = await BanReport.findOne({ user: user._id, status: 'pending' });
    if (existingPending) return res.status(400).json({ message: 'Une demande est déjà en attente.' });

    const report = await BanReport.create({ user: user._id, email, reason });
    res.status(201).json({ message: 'Demande envoyée.', report: {
      _id: report._id,
      email: report.email,
      reason: report.reason,
      status: report.status,
      createdAt: report.createdAt
    }});
  } catch (err) {
    console.error('submitReport error:', err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// Admin: list ban reports
const listReports = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const query = {};
    if (status) query.status = status;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [items, total] = await Promise.all([
      BanReport.find(query)
        .populate('user', 'name email role isBanned')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      BanReport.countDocuments(query)
    ]);

    res.json({ items, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error('listReports error:', err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// Admin: resolve a report (unban or deny)
const resolveReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { action, note } = req.body; // action: 'unban' | 'deny'
    const report = await BanReport.findById(id).populate('user');
    if (!report) return res.status(404).json({ message: 'Report introuvable.' });
    if (report.status === 'resolved') return res.status(400).json({ message: 'Report déjà résolu.' });

    let actionDetails = {};
    
    if (action === 'unban') {
      report.outcome = 'unbanned';
      if (report.user && report.user.isBanned) {
        // Journalisation du débannissement via le rapport
        actionDetails = {
          action: 'REPORT_RESOLVED_UNBAN',
          message: 'Débannissement effectué suite à un rapport',
          details: {
            reportId: report._id,
            originalReason: report.reason,
            adminNote: note || 'Aucune note fournie',
            resolvedBy: req.user?._id,
            resolvedByEmail: req.user?.email,
            targetUserId: report.user._id,
            targetUserEmail: report.user.email
          }
        };
        
        report.user.isBanned = false;
        report.user.banReason = undefined;
        report.user.banDate = undefined;
        await report.user.save();
      }
    } else if (action === 'deny') {
      report.outcome = 'denied';
      
      // Journalisation du rejet de la demande de débannissement
      actionDetails = {
        action: 'REPORT_DENIED',
        message: 'Demande de débannissement rejetée',
        details: {
          reportId: report._id,
          originalReason: report.reason,
          adminNote: note || 'Aucune note fournie',
          resolvedBy: req.user?._id,
          resolvedByEmail: req.user?.email,
          targetUserId: report.user?._id,
          targetUserEmail: report.user?.email || report.email
        }
      };
    } else {
      return res.status(400).json({ message: 'Action invalide.' });
    }

    report.status = 'resolved';
    report.note = note || '';
    report.resolvedBy = req.user?._id || null;
    report.resolvedAt = new Date();
    await report.save();
    
    // Journalisation de l'action
    if (actionDetails.action) {
      await logActivity({
        userId: req.user?._id,
        action: actionDetails.action,
        req,
        details: actionDetails.details
      });
    }
    
    // Envoi d'un email de notification si l'utilisateur existe et a un email
    if (report.user?.email && process.env.NODE_ENV === 'production') {
      try {
        const subject = action === 'unban' 
          ? 'Votre demande de réactivation de compte a été acceptée' 
          : 'Décision concernant votre demande de réactivation de compte';
        
        const text = action === 'unban'
          ? `Bonjour ${report.user.name || ''},\n\n` +
            `Votre demande de réactivation de compte a été acceptée. Votre compte a été réactivé avec succès.\n` +
            `Note de l'administrateur : ${note || 'Aucune note fournie'}\n\n` +
            `Vous pouvez désormais vous connecter à nouveau à votre compte.\n\n` +
            `Cordialement,\nL'équipe d'administration`
          : `Bonjour ${report.user.name || 'utilisateur'},\n\n` +
            `Après examen de votre demande, nous sommes au regret de vous informer que votre demande de réactivation de compte a été refusée.\n` +
            `Raison du refus : ${note || 'Aucune raison spécifiée'}\n\n` +
            `Si vous avez des questions, n'hésitez pas à nous contacter.\n\n` +
            `Cordialement,\nL'équipe d'administration`;
        
        await sendEmail(report.user.email, subject, text, text.replace(/\n/g, '<br>'));
      } catch (emailError) {
        console.error('Erreur lors de l\'envoi de l\'email de notification:', emailError);
      }
    }

    res.json({ 
      message: `Report ${action === 'unban' ? 'accepté' : 'refusé'} avec succès.`,
      report: {
        _id: report._id,
        status: report.status,
        outcome: report.outcome,
        note: report.note,
        resolvedBy: report.resolvedBy,
        resolvedAt: report.resolvedAt
      }
    });
  } catch (err) {
    console.error('resolveReport error:', err);
    res.status(500).json({ 
      message: 'Erreur serveur lors du traitement de la demande de rapport.',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

module.exports = { submitReport, listReports, resolveReport };
