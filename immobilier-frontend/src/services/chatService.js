import axios from 'axios';

const API_URL = 'http://localhost:5000/api/chat';

const getUsers = (token) => {
  return axios.get(`${API_URL}/users`, {
    headers: { Authorization: `Bearer ${token}` }
  });
};

const getMessages = (userId, token) => {
  return axios.get(`${API_URL}/messages/${userId}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
};

const sendMessage = (formData, token) => {
  return axios.post(`${API_URL}/messages`, formData, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'multipart/form-data'
    }
  });
};

export default {
  getUsers,
  getMessages,
  sendMessage
};
