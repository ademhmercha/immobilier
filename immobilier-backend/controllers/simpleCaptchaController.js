const crypto = require('crypto');

// Internal secret solely for signing the math challenge in dev/prod without .env
// Note: This is adequate for basic bot-throttling. For high-security, use an external service or rotate via env.
const INTERNAL_SECRET = 'simple_captcha_internal_secret_v1';

// Helper to sign payload
function sign(payload) {
  const secret = INTERNAL_SECRET;
  const data = JSON.stringify(payload);
  const hmac = crypto.createHmac('sha256', secret).update(data).digest('hex');
  return hmac;
}

// GET /api/simple-captcha/challenge
// Returns: { id, question, token, expiresAt }
// question example: "Combien font 7 + 4 ?"
const getChallenge = (req, res) => {
  // generate two numbers and operator
  const a = Math.floor(Math.random() * 10) + 1; // 1..10
  const b = Math.floor(Math.random() * 10) + 1;
  const ops = ['+', '-'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const answer = op === '+' ? a + b : a - b;
  const id = crypto.randomBytes(8).toString('hex');
  const expiresAt = Date.now() + 1000 * 60 * 3; // 3 minutes

  const payload = { id, answer, expiresAt };
  const token = sign(payload);

  const question = `Combien font ${a} ${op} ${b} ?`;
  res.json({ id, question, token, expiresAt });
};

// POST /api/simple-captcha/validate
// Body: { id, token, answer }
// Returns: { success: true }
const validateAnswer = (req, res) => {
  try {
    const { id, token, answer } = req.body || {};
    if (!id || !token || (answer === undefined || answer === null)) {
      return res.status(400).json({ success: false, message: 'Champs manquants' });
    }
    // We cannot trust client to send original payload, so reconstruct unknown answer by trying plausible window
    // Better: embed info within token: we used HMAC of JSON payload, so we must re-derive same payload to verify.
    // To achieve that, we include id, answer, expiresAt inside payload and verify HMAC by brute forcing? Not needed.
    // Improvement: send back the signed payload structure too. But we can keep token as HMAC of payload and return payload in a compact form.
    // We'll accept token as HMAC of { id, answer, expiresAt } that client must echo back as 'token' along with 'id' and 'answer'.

    // Since we don't store state, we must verify by recomputing sign with provided answer.
    const fakeExpires = Date.now() + 1; // will be replaced by acceptable skew, but we can't know exact expiresAt now.
    // To solve statelessly, we need client to send 'expiresAt' back as well. If missing, reject.
    const { expiresAt } = req.body || {};
    if (!expiresAt) {
      return res.status(400).json({ success: false, message: 'expiresAt manquant' });
    }
    if (Date.now() > Number(expiresAt)) {
      return res.status(400).json({ success: false, message: 'Captcha expiré' });
    }

    const payload = { id, answer: Number(answer), expiresAt: Number(expiresAt) };
    const expected = sign(payload);
    if (expected !== token) {
      return res.status(400).json({ success: false, message: 'Signature invalide' });
    }

    return res.json({ success: true });
  } catch (e) {
    console.error('Erreur simple captcha:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
};

module.exports = { getChallenge, validateAnswer };
