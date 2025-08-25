import api from './axiosConfig';

const notificationService = {
  async list(limit = 100) {
    const { data } = await api.get(`/notifications?limit=${limit}`);
    return data.notifications || [];
  }
};

export default notificationService;
