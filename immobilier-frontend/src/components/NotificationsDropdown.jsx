import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, Sofa, Building, ChevronRight } from 'lucide-react';
import notificationService from '@/services/notificationService';
import meubleService from '@/services/meubleService';
import locationService from '@/services/locationService';
import getSocket from '@/lib/socket';
import { Link } from 'react-router-dom';

export default function NotificationsDropdown({ open, onClose }) {
  const { t } = useTranslation();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const panelRef = useRef(null);

  // Close on outside click / Escape
  useEffect(() => {
    function handleClickOutside(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        onClose && onClose();
      }
    }
    function handleKey(e) {
      if (e.key === 'Escape') onClose && onClose();
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKey);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleKey);
      };
    }
  }, [open, onClose]);

  // Enrich notifications with detail data (type/prix/title)
  const enrichOne = async (n) => {
    try {
      if (n.kind === 'location') {
        const res = await locationService.obtenirLocation(n.refId);
        const loc = res.location || res;
        const owner = loc.user ? (loc.user.name || loc.user.email || '') : '';
        return {
          ...n,
          titre: loc.titre || n.titre,
          type: loc.type_location,
          prix: loc.prix,
          owner,
          route: `/locations/${n.refId}`,
          icon: 'location',
        };
      } else {
        const res = await meubleService.obtenirMeuble(n.refId);
        const meub = res.meuble || res;
        const owner = meub.user ? (meub.user.name || meub.user.email || '') : '';
        return {
          ...n,
          titre: meub.titre || n.titre,
          type: meub.type,
          prix: meub.prix,
          owner,
          route: `/meubles/${n.refId}`,
          icon: 'meuble',
        };
      }
    } catch (e) {
      return {
        ...n,
        route: n.kind === 'location' ? `/locations/${n.refId}` : `/meubles/${n.refId}`,
        icon: n.kind === 'location' ? 'location' : 'meuble',
      };
    }
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await notificationService.list(10);
      const enriched = await Promise.all(list.map(enrichOne));
      setItems(enriched);
    } catch (e) {
      setError(t('notifications.loading_error'));
    } finally {
      setLoading(false);
    }
  };

  // Load on open
  useEffect(() => {
    if (open) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Realtime updates
  useEffect(() => {
    const socket = getSocket();
    const handler = async (payload) => {
      const base = {
        _id: `${payload.kind}-${payload.id}-${Date.now()}`,
        kind: payload.kind,
        refId: payload.id,
        titre: payload.titre,
        createdAt: payload.createdAt || new Date().toISOString(),
      };
      const enriched = await enrichOne(base);
      setItems((prev) => [enriched, ...prev].slice(0, 10));
    };
    socket.on('announcement:new', handler);
    return () => socket.off('announcement:new', handler);
  }, []);

  if (!open) return null;

  return (
    <div ref={panelRef} className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-lg ring-1 ring-black/5 z-50">
      <div className="px-4 py-3 border-b flex items-center gap-2">
        <Bell className="h-4 w-4 text-blue-600" />
        <span className="font-medium">{t('notifications.title')}</span>
      </div>
      <div className="max-h-96 overflow-auto">
        {loading && <div className="p-4 text-sm text-gray-500">{t('notifications.loading')}</div>}
        {error && <div className="p-4 text-sm text-red-600">{error}</div>}
        {!loading && !error && items.length === 0 && (
          <div className="p-4 text-sm text-gray-500">{t('notifications.no_items')}</div>
        )}
        <ul className="divide-y">
          {items.map((n) => (
            <li key={n._id} className="p-3 hover:bg-gray-50">
              <Link to={n.route || '#'} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`h-9 w-9 rounded-full flex items-center justify-center ${n.icon === 'location' ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'}`}>
                    {n.icon === 'location' ? <Building className="h-5 w-5" /> : <Sofa className="h-5 w-5" />}
                  </div>
                  <div>
                    <div className="text-sm font-medium line-clamp-1">{n.titre || (n.icon === 'location' ? t('notifications.new_rental') : t('notifications.new_furniture'))}</div>
                    <div className="text-xs text-gray-500 mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
                      {n.type ? <span>{t('notifications.type')}: {n.type}</span> : null}
                      {typeof n.prix !== 'undefined' ? <span>{t('notifications.price')}: {n.prix} €</span> : null}
                      {n.owner ? <span>{t('notifications.added_by')}: {n.owner}</span> : null}
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="px-4 py-2 border-t text-right">
        <button onClick={onClose} className="text-sm text-gray-600 hover:text-gray-900">{t('notifications.close')}</button>
      </div>
    </div>
  );
}
