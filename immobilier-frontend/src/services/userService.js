import axios from './axiosConfig';

const API_URL = '/users';

// Obtenir tous les utilisateurs (admin uniquement)
const obtenirTousUtilisateurs = async (page = 1, limit = 20) => {
  try {
    const response = await axios.get(`${API_URL}/admin/all?page=${page}&limit=${limit}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération des utilisateurs' };
  }
};

// Obtenir les statistiques des utilisateurs
const obtenirStatistiquesUtilisateurs = async () => {
  try {
    const response = await axios.get(`${API_URL}/admin/stats`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération des statistiques' };
  }
};

// Supprimer un utilisateur (admin uniquement)
const supprimerUtilisateur = async (id) => {
  try {
    const response = await axios.delete(`${API_URL}/admin/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la suppression de l\'utilisateur' };
  }
};

// Modifier le rôle d'un utilisateur (admin uniquement)
const modifierRoleUtilisateur = async (id, role) => {
  try {
    const response = await axios.put(`${API_URL}/admin/${id}/role`, { role });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la modification du rôle' };
  }
};

// Activer/désactiver un utilisateur (admin uniquement)
const toggleUtilisateurActif = async (id) => {
  try {
    const response = await axios.put(`${API_URL}/admin/${id}/toggle-active`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la modification du statut' };
  }
};

// Obtenir les détails d'un utilisateur (admin uniquement)
const obtenirUtilisateur = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/admin/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération de l\'utilisateur' };
  }
};

// Rechercher des utilisateurs (admin uniquement)
const rechercherUtilisateurs = async (params) => {
  try {
    const queryString = new URLSearchParams(params).toString();
    const response = await axios.get(`${API_URL}/admin/search?${queryString}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la recherche' };
  }
};

// Obtenir l'activité récente des utilisateurs
const obtenirActiviteUtilisateurs = async (limit = 10) => {
  try {
    const response = await axios.get(`${API_URL}/admin/activity?limit=${limit}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération de l\'activité' };
  }
};

const userService = {
  obtenirTousUtilisateurs,
  obtenirStatistiquesUtilisateurs,
  supprimerUtilisateur,
  modifierRoleUtilisateur,
  toggleUtilisateurActif,
  obtenirUtilisateur,
  rechercherUtilisateurs,
  obtenirActiviteUtilisateurs,
};

export default userService;
