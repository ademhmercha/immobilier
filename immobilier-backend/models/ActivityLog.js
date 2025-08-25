const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  action: {
    type: String,
    required: true,
    enum: [
      // Authentification
      'LOGIN_SUCCESS', 'LOGIN_ATTEMPT_FAILED', 'LOGIN_ATTEMPT_BANNED', 
      'LOGOUT', 'REGISTER', 'PASSWORD_CHANGE', 'PASSWORD_RESET_REQUEST', 
      'PASSWORD_RESET_SUCCESS', 'PASSWORD_RESET_FAILED', 'PROFILE_UPDATE',
      
      // Meubles
      'FURNITURE_CREATE', 'FURNITURE_UPDATE', 'FURNITURE_DELETE',
      'FURNITURE_CREATE_ERROR', 'FURNITURE_UPDATE_ERROR', 'FURNITURE_DELETE_ERROR',
      
      // Locations
      'LOCATION_CREATE', 'LOCATION_UPDATE', 'LOCATION_DELETE',
      'LOCATION_CREATE_ERROR', 'LOCATION_UPDATE_ERROR', 'LOCATION_DELETE_ERROR',
      
      // Messages
      'MESSAGE_SEND', 'MESSAGE_DELETE',
      
      // Administration
      'USER_BAN', 'USER_UNBAN', 'USER_BANNED', 'USER_UNBANNED', 'ROLE_CHANGE', 'USER_ROLE_UPDATE',
      'REPORT_RESOLVED_UNBAN', 'REPORT_DENIED',
      
      // Autres
      'USER_REGISTER'
    ]
  },
  ipAddress: {
    type: String,
    required: true
  },
  userAgent: {
    type: String,
    required: true
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  status: {
    type: String,
    enum: ['SUCCESS', 'FAILURE', 'PENDING'],
    default: 'SUCCESS'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for faster querying
activityLogSchema.index({ user: 1, createdAt: -1 });
activityLogSchema.index({ action: 1, createdAt: -1 });

// Virtual for formatted date
activityLogSchema.virtual('formattedDate').get(function() {
  return this.createdAt.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
});

module.exports = mongoose.model('ActivityLog', activityLogSchema);
