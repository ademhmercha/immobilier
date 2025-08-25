import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../services/authService';
import { 
  getMyActivityLogs, 
  getAllActivityLogs, 
  getActionLabel, 
  getActionIcon,
  actionLabels
} from '../services/activityLogService';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Calendar as CalendarIcon, Search, X } from 'lucide-react';
import { Calendar } from './ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { cn } from '../lib/utils';

const ActivityLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({
    action: 'all',
    startDate: null,
    endDate: null,
    search: '',
    username: ''
  });
  const [date, setDate] = useState({
    from: null,
    to: null
  });
  
  const [currentUser, setCurrentUser] = useState(null);
  const [initialized, setInitialized] = useState(false);
  const navigate = useNavigate();
  const limit = 10;

  useEffect(() => {
    // Récupérer l'utilisateur actuel
    const userData = authService.getCurrentUser();
    console.log('🔑 Current user from authService:', userData);
    
    if (!userData) {
      console.log('⚠️ No user found, redirecting to login');
      navigate('/login');
      return;
    }
    
    // Extraire les données de l'utilisateur de la réponse
    const user = userData.user || userData;
    console.log('👤 User object:', user);
    
    setCurrentUser({
      _id: user.id || user._id,
      name: user.name,
      email: user.email,
      role: user.role || 'user', // Valeur par défaut si le rôle n'est pas défini
      ...user // Conserver toutes les autres propriétés
    });
    
    setInitialized(true);
  }, []);
  
  useEffect(() => {
    // Ne faire la requête que si l'utilisateur est initialisé
    if (initialized && currentUser) {
      console.log('🔄 Fetching logs with user:', { 
        id: currentUser._id, 
        role: currentUser.role,
        page,
        filters,
        isAdmin: currentUser.role === 'admin'
      });
      
      // Vérifier si l'utilisateur est bien authentifié
      const token = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')).token : null;
      console.log('🔑 Token présent:', !!token);
      
      fetchLogs().catch(err => {
        console.error('❌ Erreur dans fetchLogs:', err);
        setError(err.message || 'Une erreur est survenue lors du chargement des logs');
      });
    }
  }, [page, filters, initialized]);

  const fetchLogs = async () => {
    if (!currentUser) {
      console.error('❌ Cannot fetch logs: no current user');
      setError('Utilisateur non connecté');
      setLoading(false);
      setInitialLoading(false);
      return;
    }
    
    console.log('🔍 fetchLogs - currentUser:', {
      id: currentUser._id,
      role: currentUser.role,
      isAdmin: currentUser.role === 'admin'
    });

    try {
      setLoading(true);
      
      const params = {
        page,
        limit,
        action: filters.action !== 'all' ? filters.action : undefined,
        startDate: date.from ? date.from.toISOString() : undefined,
        endDate: date.to ? date.to.toISOString() : undefined,
        search: filters.search || undefined,
        username: filters.username || undefined
      };

      // Utiliser getAllActivityLogs si l'utilisateur est admin, sinon getMyActivityLogs
      const isAdmin = currentUser.role === 'admin';
      const fetchFunction = isAdmin ? getAllActivityLogs : getMyActivityLogs;
      
      console.log('🔵 Fonction d\'API sélectionnée:', fetchFunction.name, '- isAdmin:', isAdmin);
      console.log('🔵 URL de l\'API:', isAdmin ? '/api/activity-logs' : '/api/activity-logs/me');
      
      console.log('🔍 Fetching logs with params:', { 
        isAdmin, 
        currentUserId: currentUser._id,
        currentUserRole: currentUser.role,
        params 
      });
      
      console.log('📡 Appel API vers:', fetchFunction.name, 'avec params:', JSON.stringify(params, null, 2));
      
      console.log('🟡 Appel API en cours vers:', fetchFunction.name);
      const response = await fetchFunction(params);
      
      console.log('🟢 Réponse brute de l\'API:', {
        status: response?.status,
        hasData: !!response?.data,
        dataType: response?.data ? typeof response.data : 'undefined',
        isArray: Array.isArray(response?.data),
        dataSample: Array.isArray(response?.data) ? response.data.slice(0, 2) : response?.data
      });
      
      if (!response) {
        throw new Error('Aucune réponse du serveur');
      }
      
      if (!response.data) {
        console.error('❌ Réponse invalide du serveur - pas de data:', response);
        throw new Error('Format de réponse inattendu du serveur');
      }
      
      // Vérifier si data est un tableau
      if (!Array.isArray(response.data)) {
        console.error('❌ La propriété data doit être un tableau, reçu:', typeof response.data, response.data);
        throw new Error('Format de données inattendu');
      }
      
      console.log(`📊 ${response.data.length} logs reçus`, {
        sampleUser: response.data[0]?.user,
        sampleAction: response.data[0]?.action,
        sampleDetails: response.data[0]?.details
      });
      
      console.log('📊 Logs response:', { 
        dataCount: response.data.length,
        dataSample: response.data.slice(0, 2),
        pages: response.pages,
        total: response.total,
        count: response.count,
        allUserIds: [...new Set(response.data.map(log => log.user?._id || 'no-user'))]
      });
      
      // Vérifier si les données contiennent des logs d'autres utilisateurs
      if (isAdmin && response.data.length > 0) {
        const otherUsersLogs = response.data.filter(log => 
          log.user && log.user._id !== currentUser._id
        );
        console.log('👥 Logs from other users:', {
          count: otherUsersLogs.length,
          sample: otherUsersLogs.slice(0, 2).map(log => ({
            id: log._id,
            userId: log.user?._id,
            userName: log.user?.name,
            userEmail: log.user?.email,
            action: log.action,
            details: log.details
          }))
        });
      }
      
      // Trier les logs par date décroissante
      const sortedLogs = [...response.data].sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
      );
      
      console.log('🔵 Mise à jour des logs dans l\'état du composant', {
        logsCount: sortedLogs.length,
        total: response.total,
        totalPages: Math.ceil(response.total / limit),
        sampleLog: sortedLogs[0]
      });
      
      // Mettre à jour l'état avec les logs triés
      setLogs(sortedLogs);
      setTotalPages(Math.ceil(response.total / limit));
      setError(null);
      
      console.log('🟢 Logs mis à jour dans l\'état. Nombre de logs:', sortedLogs.length);
    } catch (err) {
      console.error('❌ Error fetching activity logs:', {
        error: err,
        message: err.message,
        stack: err.stack
      });
      setError(err.message || 'Erreur lors du chargement des journaux d\'activité');
    } finally {
      setLoading(false);
      setInitialLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
    setPage(1); // Reset to first page when filters change
  };

  const resetFilters = () => {
    setFilters({
      action: '',
      startDate: null,
      endDate: null,
      search: '',
      username: ''
    });
    setDate({ from: null, to: null });
    setPage(1);
  };

  const handleDateSelect = (range) => {
    setDate(range);
    setFilters(prev => ({
      ...prev,
      startDate: range?.from || null,
      endDate: range?.to || null
    }));
    setPage(1);
  };

  // Get unique action types for filter
  const actionTypes = Object.keys(actionLabels);

  const formatDateTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return format(date, 'PPpp', { locale: fr });
  };

  return (
    <Card className="w-full max-w-6xl mx-auto mt-6">
      <CardHeader>
        <div className="flex flex-col space-y-2">
          <CardTitle className="text-2xl font-bold">
            Journal d'activité
            {currentUser?.role === 'admin' && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                (Vue administrateur)
              </span>
            )}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Consultez l'historique complet des activités du système
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-2">
            <div className="flex flex-col gap-4 mb-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Input
                    placeholder="Rechercher dans les détails..."
                    value={filters.search}
                    onChange={(e) => setFilters({...filters, search: e.target.value})}
                    className="w-full"
                  />
                </div>
                <div>
                  <Input
                    placeholder="Filtrer par nom d'utilisateur"
                    value={filters.username}
                    onChange={(e) => setFilters({...filters, username: e.target.value})}
                    className="w-full"
                  />
                </div>
              </div>
            </div>
            <Select
              value={filters.action}
              onValueChange={(value) => handleFilterChange('action', value)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Tous les types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les types</SelectItem>
                {actionTypes.map((action) => (
                  <SelectItem key={action} value={action}>
                    {getActionLabel(action) || action}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-[240px] justify-start text-left font-normal",
                    (!date.from && !date.to) && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date?.from ? (
                    date.to ? (
                      <>
                        {format(date.from, "PPP", { locale: fr })} -{" "}
                        {format(date.to, "PPP", { locale: fr })}
                      </>
                    ) : (
                      format(date.from, "PPP", { locale: fr })
                    )
                  ) : (
                    <span>Période</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={date?.from}
                  selected={date}
                  onSelect={handleDateSelect}
                  numberOfMonths={2}
                  locale={fr}
                />
              </PopoverContent>
            </Popover>
            {(filters.action || filters.search || date.from || date.to) && (
              <Button
                variant="ghost"
                onClick={resetFilters}
                className="h-10 px-3"
              >
                <X className="h-4 w-4 mr-1" />
                Réinitialiser
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {initialLoading ? (
          <div className="flex justify-center items-center h-40">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-destructive">
            {error}
          </div>
        ) : logs.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">
            Aucune activité trouvée
          </div>
        ) : (
          <div className="divide-y">
            {console.log('📝 Rendu des logs:', {
              logsCount: logs.length,
              currentUserRole: currentUser?.role,
              sampleLog: logs[0]
            })}
            {logs.map((log) => {
              console.log('📋 Affichage du log:', {
                logId: log._id,
                action: log.action,
                userId: log.user?._id,
                userName: log.user?.name,
                userRole: log.user?.role,
                isCurrentUser: log.user?._id === currentUser?._id
              });
              
              return (
                <div key={log._id} className="p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex flex-col space-y-1">
                    <div className="flex items-center space-x-2">
                      <div className="text-sm font-medium">
                        {getActionLabel(log.action)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {format(new Date(log.createdAt), 'PPpp', { locale: fr })}
                      </div>
                    </div>
                    {currentUser?.role === 'admin' && (
                      <div className="text-xs text-muted-foreground">
                        Utilisateur: {log.user?.name || 'Système'} ({log.user?.email || 'système'})
                        {log.user?.role && ` - ${log.user.role}`}
                      </div>
                    )}
                    {log.details && (
                      <div className="mt-1 text-sm">
                        {log.details.message && (
                          <p className="text-muted-foreground">{log.details.message}</p>
                        )}
                        {log.details.error && (
                          <p className="text-destructive">Erreur: {log.details.error}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t">
            <Button
              variant="outline"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
            >
              Précédent
            </Button>
            <div className="text-sm text-muted-foreground">
              Page {page} sur {totalPages}
            </div>
            <Button
              variant="outline"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages || loading}
            >
              Suivant
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ActivityLogs;
