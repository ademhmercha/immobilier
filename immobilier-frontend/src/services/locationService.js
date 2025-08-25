import axios from './axiosConfig';

const API_URL = '/locations';

// Ajouter une location
const ajouterLocation = async (formData) => {
  try {
    const response = await axios.post(API_URL, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de l\'ajout de la location' };
  }
};

// Obtenir toutes les locations (public)
const obtenirLocations = async (page = 1, limit = 10) => {
  try {
    const response = await axios.get(`${API_URL}?page=${page}&limit=${limit}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération des locations' };
  }
};

// Obtenir les locations de l'utilisateur connecté
const obtenirMesLocations = async () => {
  try {
    const response = await axios.get(`${API_URL}/user/mes-locations`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération de vos locations' };
  }
};

// Obtenir toutes les locations (admin)
const obtenirToutesLocations = async (page = 1, limit = 20) => {
  try {
    const response = await axios.get(`${API_URL}/admin/all?page=${page}&limit=${limit}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération des locations' };
  }
};

// Rechercher des locations
const rechercherLocations = async (params) => {
  try {
    const queryString = new URLSearchParams(params).toString();
    const response = await axios.get(`${API_URL}/recherche?${queryString}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la recherche' };
  }
};

// Obtenir une location par ID
const obtenirLocation = async (id) => {
  try {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la récupération de la location' };
  }
};

// Modifier une location
const modifierLocation = async (id, formData) => {
  try {
    const response = await axios.put(`${API_URL}/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la modification de la location' };
  }
};

// Supprimer une location
const supprimerLocation = async (id) => {
  try {
    const response = await axios.delete(`${API_URL}/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || { message: 'Erreur lors de la suppression de la location' };
  }
};

const locationService = {
  ajouterLocation,
  obtenirLocations,
  obtenirMesLocations,
  obtenirToutesLocations,
  rechercherLocations,
  obtenirLocation,
  modifierLocation,
  supprimerLocation,
};

export default locationService;

