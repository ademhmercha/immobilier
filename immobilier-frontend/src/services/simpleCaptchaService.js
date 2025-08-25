import api from './axiosConfig';

const simpleCaptchaService = {
  async getChallenge() {
    const { data } = await api.get('/simple-captcha/challenge');
    return data; // { id, question, token, expiresAt }
  },
  async validate(payload) {
    const { data } = await api.post('/simple-captcha/validate', payload);
    return data; // { success: true }
  },
};

export default simpleCaptchaService;
