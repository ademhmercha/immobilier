const https = require('https');
const crypto = require('crypto');

// Geetest v4: we only need captcha_id (public) and captcha_key (secret)
// Set in .env: GEETEST_CAPTCHA_ID and GEETEST_CAPTCHA_KEY

function postJSON(hostname, path, data) {
  const payload = JSON.stringify(data);
  const options = {
    hostname,
    port: 443,
    path,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload)
    }
  };
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

// GET /api/captcha/register -> returns public captcha id
const registerCaptcha = async (req, res) => {
  try {
    const captcha_id = process.env.GEETEST_CAPTCHA_ID;
    if (!captcha_id) {
      return res.status(500).json({ message: 'GEETEST_CAPTCHA_ID manquant dans .env' });
    }
    res.json({ captcha_id });
  } catch (e) {
    res.status(500).json({ message: 'Erreur serveur captcha' });
  }
};

// POST /api/captcha/validate -> body contains fields from client
// Expected body: { captcha_id, lot_number, captcha_output, pass_token, gen_time }
const validateCaptcha = async (req, res) => {
  try {
    const { captcha_id, lot_number, captcha_output, pass_token, gen_time } = req.body || {};
    const secret_key = process.env.GEETEST_CAPTCHA_KEY;
    if (!captcha_id || !lot_number || !captcha_output || !pass_token || !gen_time) {
      return res.status(400).json({ success: false, message: 'Champs captcha manquants' });
    }
    if (!secret_key) {
      return res.status(500).json({ success: false, message: 'GEETEST_CAPTCHA_KEY manquant dans .env' });
    }

    // Compute sign_token = HMAC-SHA256(secret_key, lot_number)
    const sign_token = crypto.createHmac('sha256', secret_key).update(lot_number).digest('hex');

    const payload = {
      captcha_id,
      lot_number,
      captcha_output,
      pass_token,
      gen_time,
      sign_token,
    };

    const { status, data } = await postJSON('gcaptcha4.geetest.com', '/validate', payload);
    if (status === 200 && data && data.result === 'success') {
      return res.json({ success: true });
    }
    return res.status(400).json({ success: false, data });
  } catch (e) {
    console.error('Erreur validation Geetest:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur Geetest' });
  }
};

module.exports = { registerCaptcha, validateCaptcha };
