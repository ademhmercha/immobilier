import axios from './axiosConfig';

const API_URL = '/activity-logs';

// Get current user's activity logs
export const getMyActivityLogs = async (params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/me`, { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Error fetching activity logs' };
  }
};

// Get activity logs for a specific user (admin only)
export const getUserActivityLogs = async (userId, params = {}) => {
  try {
    const response = await axios.get(`${API_URL}/user/${userId}`, { params });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Error fetching user activity logs' };
  }
};

// Get all activity logs (admin only)
export const getAllActivityLogs = async (params = {}) => {
  try {
    // Si un nom d'utilisateur est fourni, on l'ajoute aux paramètres
    const queryParams = { ...params };
    if (queryParams.username) {
      queryParams.username = queryParams.username.trim();
    }
    const response = await axios.get(API_URL, { params: queryParams });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Error fetching all activity logs' };
  }
};

// Action labels for display
export const actionLabels = {
  // Authentification
  LOGIN_SUCCESS: 'Connexion réussie',
  LOGIN_ATTEMPT_FAILED: 'Tentative de connexion échouée',
  LOGIN_ATTEMPT_BANNED: 'Tentative de connexion - Compte banni',
  LOGOUT: 'Déconnexion',
  REGISTER: 'Inscription',
  USER_REGISTER: 'Nouvel utilisateur enregistré',
  PASSWORD_CHANGE: 'Changement de mot de passe',
  PROFILE_UPDATE: 'Mise à jour du profil',
  
  // Meubles
  FURNITURE_CREATE: 'Ajout de meuble',
  FURNITURE_UPDATE: 'Modification de meuble',
  FURNITURE_DELETE: 'Suppression de meuble',
  FURNITURE_CREATE_ERROR: 'Erreur d\'ajout de meuble',
  FURNITURE_UPDATE_ERROR: 'Erreur de modification de meuble',
  FURNITURE_DELETE_ERROR: 'Erreur de suppression de meuble',
  
  // Locations
  LOCATION_CREATE: 'Ajout de location',
  LOCATION_UPDATE: 'Modification de location',
  LOCATION_DELETE: 'Suppression de location',
  LOCATION_CREATE_ERROR: 'Erreur d\'ajout de location',
  LOCATION_UPDATE_ERROR: 'Erreur de modification de location',
  LOCATION_DELETE_ERROR: 'Erreur de suppression de location',
  
  // Messages
  MESSAGE_SEND: 'Envoi de message',
  MESSAGE_DELETE: 'Suppression de message',
  
  // Administration
  USER_BANNED: 'Bannissement utilisateur',
  USER_UNBANNED: 'Débannissement utilisateur',
  USER_ROLE_UPDATE: 'Modification du rôle utilisateur',
  REPORT_RESOLVED_UNBAN: 'Rapport accepté - Utilisateur débanni',
  REPORT_DENIED: 'Rapport rejeté',
};

// Get display label for an action
export const getActionLabel = (action) => {
  return actionLabels[action] || action;
};

// Get icon for an action
export const getActionIcon = (action) => {
  const icons = {
    LOGIN: 'login',
    LOGOUT: 'log-out',
    REGISTER: 'user-plus',
    PASSWORD_CHANGE: 'lock',
    PROFILE_UPDATE: 'user',
    FURNITURE_CREATE: 'plus-circle',
    FURNITURE_UPDATE: 'edit',
    FURNITURE_DELETE: 'trash-2',
    LOCATION_CREATE: 'home',
    LOCATION_UPDATE: 'edit-2',
    LOCATION_DELETE: 'trash-2',
    MESSAGE_SEND: 'message-square',
    MESSAGE_DELETE: 'trash-2',
    USER_BANNED: 'user-x',
    USER_UNBANNED: 'user-check',
    USER_ROLE_UPDATE: 'shield',
    REPORT_RESOLVED_UNBAN: 'thumbs-up',
    REPORT_DENIED: 'thumbs-down',
  };
  return icons[action] || 'activity';
};
