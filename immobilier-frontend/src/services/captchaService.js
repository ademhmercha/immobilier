import api from './axiosConfig';

const captchaService = {
  async register() {
    const { data } = await api.get('/captcha/register');
    return data; // { captcha_id }
  },
  async validate(payload) {
    const { data } = await api.post('/captcha/validate', payload);
    return data; // { success: true }
  },
};

export default captchaService;
