import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, ChevronRight } from 'lucide-react';
import notificationService from '@/services/notificationService';
import getSocket from '@/lib/socket';
import { Link } from 'react-router-dom';

export default function Notifications({ onOpen }) {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await notificationService.list(100);
        setItems(list);
        // Reset badge non lus si fourni
        onOpen && onOpen();
      } catch (e) {
        setError(t('notifications.loading_error'));
      } finally {
        setLoading(false);
      }
    })();
  }, [onOpen, t]);

  useEffect(() => {
    const socket = getSocket();
    const handler = (payload) => {
      // Préprend la nouvelle notification en temps réel
      setItems((prev) => [{
        _id: `${payload.kind}-${payload.id}-${Date.now()}`,
        kind: payload.kind,
        refId: payload.id,
        titre: payload.titre,
        createdAt: payload.createdAt || new Date().toISOString(),
      }, ...prev]);
    };
    socket.on('announcement:new', handler);
    return () => socket.off('announcement:new', handler);
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-16">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="ml-4 text-gray-600">{t('notifications.loading')}</p>
      </div>
    );
  }

  if (error) {
    return <div className="text-red-600">{error}</div>;
  }

  if (!items.length) {
    return (
      <div className="text-center text-gray-600 py-16">
        <Bell className="mx-auto h-10 w-10 text-gray-400" />
        <p className="mt-2">{t('notifications.no_notifications')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold mb-4 flex items-center gap-2">
        <Bell className="h-6 w-6 text-blue-600" /> {t('notifications.title')}
      </h1>
      <ul className="divide-y rounded-md border bg-white">
        {items.map((n) => (
          <li key={n._id} className="p-4 flex items-center justify-between hover:bg-gray-50">
            <div>
              <p className="font-medium">{n.kind === 'location' ? t('notifications.rental') : t('notifications.furniture')}: {n.titre}</p>
              <p className="text-xs text-gray-500">{new Date(n.createdAt).toLocaleString()}</p>
            </div>
            <Link
              to={n.kind === 'location' ? `/locations/${n.refId}` : `/meubles/${n.refId}`}
              className="text-blue-600 hover:text-blue-800 inline-flex items-center"
            >
              {t('notifications.view')} <ChevronRight className="h-4 w-4 ml-1" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
