import axios from './axiosConfig';

const API_URL = '/meubles';

// Ajouter un meuble
const ajouterMeuble = async (formData) => {
  try {
    const response = await axios.post(API_URL, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de l\'ajout du meuble' };
  }
};

// Obtenir tous les meubles (public)
const obtenirMeubles = async (page = 1, limit = 10) => {
  try {
    const response = await axios.get(`${API_URL}?page=${page}&limit=${limit}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération des meubles' };
  }
};

// Obtenir les meubles de l'utilisateur connecté
const obtenirMesMeubles = async () => {
  try {
    const response = await axios.get(`${API_URL}/user/mes-meubles`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération de vos meubles' };
  }
};

// Obtenir tous les meubles (admin)
const obtenirTousMeubles = async (page = 1, limit = 20) => {
  try {
    const response = await axios.get(`${API_URL}/admin/all?page=${page}&limit=${limit}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération des meubles' };
  }
};

// Rechercher des meubles
const rechercherMeubles = async (params) => {
  try {
    const queryString = new URLSearchParams(params).toString();
    const response = await axios.get(`${API_URL}/recherche?${queryString}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la recherche' };
  }
};

// Obtenir un meuble par ID
const obtenirMeuble = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération du meuble' };
  }
};

// Modifier un meuble
const modifierMeuble = async (id, formData) => {
  try {
    const response = await axios.put(`${API_URL}/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la modification du meuble' };
  }
};

// Supprimer un meuble
const supprimerMeuble = async (id) => {
  try {
    const response = await axios.delete(`${API_URL}/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la suppression du meuble' };
  }
};

const meubleService = {
  ajouterMeuble,
  obtenirMeubles,
  obtenirMesMeubles,
  obtenirTousMeubles,
  rechercherMeubles,
  obtenirMeuble,
  modifierMeuble,
  supprimerMeuble,
};

export default meubleService;

