import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import locationService from '@/services/locationService';
import chatService from '@/services/chatService';

export default function LocationDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [sendSuccess, setSendSuccess] = useState(null);
  const fetchedIds = useRef(new Set());

  useEffect(() => {
    if (fetchedIds.current.has(id)) return;
    fetchedIds.current.add(id);
    (async () => {
      try {
        const res = await locationService.obtenirLocation(id);
        setData(res.location || res);
      } catch (e) {
        setError(e?.message || 'Erreur lors du chargement de la location');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return <div>Chargement…</div>;
  if (error) return <div className="text-red-600">{error}</div>;
  if (!data) return <div>Location introuvable.</div>;

  const API_ROOT = 'http://localhost:5000';

  const handleSend = async (e) => {
    e.preventDefault();
    setSendError(null);
    setSendSuccess(null);
    if (!message.trim()) {
      setSendError("Le message est vide");
      return;
    }
    try {
      setSending(true);
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
      const token = currentUser?.token;
      if (!token) {
        setSendError("Vous devez être connecté pour envoyer un message.");
        return;
      }
      const fd = new FormData();
      fd.append('receiver', data?.user?._id || data?.user?.id);
      fd.append('text', message.trim());
      await chatService.sendMessage(fd, token);
      setSendSuccess('Message envoyé au propriétaire.');
      setMessage('');
    } catch (err) {
      setSendError(err?.response?.data?.message || 'Erreur lors de l\'envoi du message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto bg-white p-6 rounded-md shadow dark:bg-gray-800 dark:text-gray-100">
      <h1 className="text-2xl font-semibold mb-2">{data.titre}</h1>
      <p className="text-gray-700 mb-4">{data.description}</p>
      {Array.isArray(data.images) && data.images.length > 0 && (
        <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {data.images.map((img, idx) => (
            <img
              key={idx}
              src={`${API_ROOT}/uploads/${img}`}
              alt={`${data.titre}-${idx}`}
              className="w-full h-56 object-cover rounded"
            />
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div><span className="font-medium">Type:</span> {data.type_location}</div>
        <div><span className="font-medium">Prix:</span> {data.prix} MAD</div>
        <div><span className="font-medium">Adresse:</span> {data.adresse}</div>
        <div><span className="font-medium">Chambres:</span> {data.nbre_chambres}</div>
        <div><span className="font-medium">Salles d'eau:</span> {data.nbre_salle_deau}</div>
        <div><span className="font-medium">Surface:</span> {data.surface} m²</div>
        <div><span className="font-medium">Coordonnées:</span> {data.latitude}, {data.longitude}</div>
        <div><span className="font-medium">Créé le:</span> {new Date(data.createdAt).toLocaleString()}</div>
        {data.user && (
          <div className="col-span-2 text-sm text-gray-600">
            <span className="font-medium">Propriétaire:</span> {data.user.name} ({data.user.email})
          </div>
        )}
      </div>

      {/* Formulaire d'envoi de message au propriétaire */}
      <div className="mt-6 border-t pt-4">
        <h2 className="text-lg font-medium mb-2">Contacter le propriétaire</h2>
        <form onSubmit={handleSend} className="space-y-3">
          <textarea
            className="w-full border rounded p-2 bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
            rows={3}
            placeholder="Votre message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          {sendError && <div className="text-red-600 text-sm">{sendError}</div>}
          {sendSuccess && <div className="text-green-600 text-sm">{sendSuccess}</div>}
          <button
            type="submit"
            disabled={sending}
            className={`px-4 py-2 rounded text-white ${sending ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}
          >
            {sending ? 'Envoi…' : 'Envoyer un message'}
          </button>
        </form>
      </div>
      <div className="mt-6">
        <Link to="/rechercher-locations" className="text-blue-600 hover:underline">Retour</Link>
      </div>
    </div>
  );
}
