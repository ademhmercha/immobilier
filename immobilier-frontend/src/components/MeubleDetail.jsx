import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MessageSquare, ArrowLeft, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import meubleService from '@/services/meubleService';
import chatService from '@/services/chatService';
import authService from '@/services/authService';

export default function MeubleDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [sendSuccess, setSendSuccess] = useState(null);
  const { toast } = useToast();
  const fetchedIds = useRef(new Set());

  // Charger les détails du meuble
  useEffect(() => {
    if (fetchedIds.current.has(id)) return;
    fetchedIds.current.add(id);
    
    const loadMeuble = async () => {
      try {
        setLoading(true);
        const res = await meubleService.obtenirMeuble(id);
        setData(res.meuble || res);
      } catch (e) {
        setError(e?.message || 'Erreur lors du chargement du meuble');
      } finally {
        setLoading(false);
      }
    };
    
    loadMeuble();
    
    return () => {
      // Nettoyer les références
      fetchedIds.current.delete(id);
    };
  }, [id]);

  if (loading) return <div>Chargement…</div>;
  if (error) return <div className="text-red-600">{error}</div>;
  if (!data) return <div>Meuble introuvable.</div>;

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
    <div className="max-w-4xl mx-auto bg-white p-6 rounded-lg shadow-lg dark:bg-gray-800 dark:text-gray-100">
      <div className="flex items-center mb-6">
        <Link 
          to="/rechercher-meubles" 
          className="flex items-center text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 mr-4"
        >
          <ArrowLeft className="h-5 w-5 mr-1" />
          Retour
        </Link>
      </div>
      
      <div className="flex flex-col md:flex-row gap-8">
        {/* Galerie d'images */}
        <div className="md:w-1/2">
          {data.image ? (
            <div className="relative rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-700 aspect-square">
              <img
                src={`${API_ROOT}/uploads/${data.image}`}
                alt={data.titre}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute top-4 right-4">
               
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center bg-gray-100 dark:bg-gray-700 rounded-lg aspect-square">
              <Sofa className="h-20 w-20 text-gray-400" />
            </div>
          )}
        </div>
        
        {/* Détails du meuble */}
        <div className="md:w-1/2">
          <div className="flex justify-between items-start mb-4">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{data.titre}</h1>
          </div>
          
          <div className="bg-blue-50 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 px-4 py-3 rounded-lg mb-6">
            <div className="text-2xl font-bold">{data.prix} MAD</div>
            <div className="text-sm text-blue-600 dark:text-blue-300">Prix de vente</div>
          </div>
          
          <div className="space-y-4 mb-6">
            <p className="text-gray-700 dark:text-gray-300">{data.description}</p>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                <div className="font-medium text-gray-500 dark:text-gray-400">Type</div>
                <div className="text-gray-900 dark:text-white">{data.type}</div>
              </div>
              <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg">
                <div className="font-medium text-gray-500 dark:text-gray-400">Localisation</div>
                <div className="text-gray-900 dark:text-white">{data.adresse}</div>
              </div>
            </div>
            
            {data.user && (
              <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <h3 className="font-medium text-gray-900 dark:text-white mb-3">Vendu par</h3>
                <div className="flex items-center space-x-4">
                  <div className="h-12 w-12 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                    <User className="h-6 w-6 text-gray-500" />
                  </div>
                  <div>
                    <div className="font-medium">{data.user.name}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">Membre depuis {new Date(data.user.createdAt).toLocaleDateString()}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          {/* Formulaire de contact */}
          <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <MessageSquare className="h-5 w-5 mr-2" />
              Contacter le vendeur
            </h2>
            
            <form onSubmit={handleSend} className="space-y-4">
              <div>
                <label htmlFor="message" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Votre message
                </label>
                <textarea
                  id="message"
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Bonjour, je suis intéressé par votre annonce..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>
              
              {sendError && (
                <div className="text-red-600 text-sm">{sendError}</div>
              )}
              
              {sendSuccess ? (
                <div className="text-green-600 text-sm">{sendSuccess}</div>
              ) : (
                <Button 
                  type="submit" 
                  disabled={sending}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {sending ? 'Envoi en cours...' : 'Envoyer un message'}
                </Button>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
