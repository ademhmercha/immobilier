import axios from './axiosConfig';

const API_URL = '/auth';

// Inscription
const register = async (userData) => {
  try {
    const response = await axios.post(`${API_URL}/register`, userData);
    if (response.data.token) {
      localStorage.setItem('user', JSON.stringify(response.data));
    }
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de l\'inscription' };
  }
};

// Connexion
const login = async (email, password) => {
  try {
    const response = await axios.post(`${API_URL}/login`, { email, password });
    if (response.data.token) {
      localStorage.setItem('user', JSON.stringify(response.data));
    }
    return response.data;
  } catch (error) {
    // Propagate HTTP status for better handling (e.g., 403 banned)
    const payload = error.response?.data || { message: 'Erreur lors de la connexion' };
    if (error.response?.status) payload.status = error.response.status;
    throw payload;
  }
};

// Déconnexion
const logout = () => {
  localStorage.removeItem('user');
  window.location.href = '/login';
};

// Obtenir l'utilisateur actuel
const getCurrentUser = () => {
  try {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'utilisateur:', error);
    return null;
  }
};

// Obtenir le token JWT de l'utilisateur connecté
const getToken = () => {
  const user = getCurrentUser();
  return user?.token || null;
};

// Vérifier si l'utilisateur est connecté
const isAuthenticated = () => {
  return !!getToken();
};

// Vérifier si l'utilisateur est admin
const isAdmin = () => {
  const user = getCurrentUser();
  return user && user.user && user.user.role === 'admin';
};

// Obtenir le profil utilisateur
const getProfile = async () => {
  try {
    const response = await axios.get(`${API_URL}/profile`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération du profil' };
  }
};

// Mettre à jour le profil
const updateProfile = async (profileData) => {
  try {
    const response = await axios.put(`${API_URL}/profile`, profileData);
    
    // Mettre à jour les données utilisateur dans le localStorage
    const currentUser = getCurrentUser();
    if (currentUser) {
      currentUser.user = { ...currentUser.user, ...response.data.user };
      localStorage.setItem('user', JSON.stringify(currentUser));
    }
    
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la mise à jour du profil' };
  }
};

const authService = {
  register,
  login,
  logout,
  getCurrentUser,
  getToken,
  isAuthenticated,
  isAdmin,
  getProfile,
  updateProfile,
};

export default authService;



// Changer le mot de passe
const changePassword = async (passwordData) => {
  try {
    const response = await axios.put(`${API_URL}/change-password`, passwordData);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors du changement de mot de passe' };
  }
};

authService.changePassword = changePassword;
