import { useEffect, useState } from 'react';
import simpleCaptchaService from '../services/simpleCaptchaService';

export default function SimpleCaptchaGate({ onPassed }) {
  const [challenge, setChallenge] = useState(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchChallenge = async () => {
    try {
      setLoading(true);
      setError(null);
      const ch = await simpleCaptchaService.getChallenge();
      setChallenge(ch);
    } catch (e) {
      setError("Impossible de charger le défi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenge();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!challenge) return;
    try {
      setLoading(true);
      const payload = {
        id: challenge.id,
        token: challenge.token,
        answer: Number(answer),
        expiresAt: challenge.expiresAt,
      };
      const res = await simpleCaptchaService.validate(payload);
      if (res && res.success) {
        onPassed?.();
      } else {
        setError('Réponse incorrecte.');
        setAnswer('');
        fetchChallenge();
      }
    } catch (e2) {
      setError('Erreur de validation, réessayez.');
      setAnswer('');
      fetchChallenge();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center">
      <div className="w-full max-w-sm bg-white shadow p-6 rounded">
        <h1 className="text-lg font-semibold mb-2">Vérification de sécurité</h1>
        <p className="text-gray-600 mb-4">Merci de répondre à la question pour continuer.</p>
        {loading && (
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-4"></div>
        )}
        {error && <div className="text-sm text-red-600 mb-2">{error}</div>}
        {challenge && !loading && (
          <form onSubmit={submit}>
            <label className="block text-sm mb-2">{challenge.question}</label>
            <input
              type="number"
              className="w-full border rounded px-3 py-2 mb-3"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              required
            />
            <div className="flex items-center justify-between">
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                disabled={loading}
              >
                Valider
              </button>
              <button
                type="button"
                className="px-3 py-2 text-sm text-gray-600 hover:underline"
                onClick={fetchChallenge}
                disabled={loading}
              >
                Nouveau défi
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
