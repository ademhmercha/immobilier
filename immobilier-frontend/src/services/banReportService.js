import api from './axiosConfig';

// Public: submit ban appeal
const submit = async ({ email, reason }) => {
  const res = await api.post('/ban-appeals', { email, reason });
  return res.data;
};

// Admin: list ban appeals
const list = async ({ page = 1, limit = 10, status } = {}) => {
  const params = { page, limit };
  if (status) params.status = status;
  const res = await api.get('/admin/ban-appeals', { params });
  return res.data;
};

// Admin: resolve appeal (action: 'unban' | 'deny')
const resolve = async (id, { action, note }) => {
  const res = await api.patch(`/admin/ban-appeals/${id}/resolve`, { action, note });
  return res.data;
};

export default { submit, list, resolve };
