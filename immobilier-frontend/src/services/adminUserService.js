import api from './axiosConfig';

const list = async ({ page = 1, limit = 10, q = '', isBanned } = {}) => {
  const params = { page, limit, q };
  if (typeof isBanned !== 'undefined') params.isBanned = isBanned;
  const res = await api.get('/admin/users', { params });
  return res.data;
};

const create = async (payload) => {
  const res = await api.post('/admin/users', payload);
  return res.data;
};

const updateRole = async (id, role) => {
  const res = await api.patch(`/admin/users/${id}/role`, { role });
  return res.data;
};

const toggleBan = async (id) => {
  const res = await api.patch(`/admin/users/${id}/ban`);
  return res.data;
};

export default { list, create, updateRole, toggleBan };
