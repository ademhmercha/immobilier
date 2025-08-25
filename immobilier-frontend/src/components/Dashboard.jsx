import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import authService from '../services/authService';
import { 
  Settings, 
  Building, 
  Sofa, 
  Trash2, 
  Eye,
  MapPin,
  Euro,
  User,
  TrendingUp,
  TrendingDown,
  Calendar,
  BarChart3,
  PieChart,
  Activity,
  Star,
  Target,
  Zap,
  Award,
  Home,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Users,
  Package
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart as RechartsPieChart, Pie, Cell, Area, AreaChart } from 'recharts';
import meubleService from '../services/meubleService';
import locationService from '../services/locationService';
import adminUserService from '../services/adminUserService';
import banReportService from '../services/banReportService';
import ActivityLogs from './ActivityLogs';

const Dashboard = () => {
  const { t } = useTranslation();
  const [meubles, setMeubles] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');
  // Users management state
  const [usersItems, setUsersItems] = useState([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPage, setUsersPage] = useState(1);
  const [usersLimit, setUsersLimit] = useState(10);
  const [usersQuery, setUsersQuery] = useState('');
  const [usersLoading, setUsersLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({ 
    name: '', 
    email: '', 
    password: '',
    role: 'user', 
    phone: '' 
  });
  const [userActionError, setUserActionError] = useState('');
  const [usersOnlyBanned, setUsersOnlyBanned] = useState(false);
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const modalRef = useRef(null);
  // Appeals state
  const [appealsItems, setAppealsItems] = useState([]);
  const [appealsTotal, setAppealsTotal] = useState(0);
  const [appealsPage, setAppealsPage] = useState(1);
  const [appealsLimit, setAppealsLimit] = useState(10);
  const [appealsStatus, setAppealsStatus] = useState('');
  const [appealsLoading, setAppealsLoading] = useState(false);
  const [appealsError, setAppealsError] = useState('');
  
  const [stats, setStats] = useState({
    // Statistiques générales
    totalMeubles: 0,
    totalLocations: 0,
    totalVues: 0,
    totalAnnonces: 0,
    
    // Statistiques meubles
    prixMoyenMeubles: 0,
    meubleLePlusVu: null,
    meubleLePlusCher: null,
    totalVuesMeubles: 0,
    
    // Statistiques locations
    prixMoyenLocations: 0,
    locationLaPlusVue: null,
    locationLaPlusChere: null,
    totalVuesLocations: 0,
    surfaceMoyenne: 0,
    
    // Analyses comparatives
    ratioMeublesLocations: 0,
    croissanceVues: 0,
    performanceGlobale: 0
  });
  
  const [chartData, setChartData] = useState({
    vuesParCategorie: [],
    prixParType: [],
    repartitionAnnonces: [],
    evolutionVues: [],
    topAnnonces: []
  });

  // Définition des éléments de la barre latérale avec traductions
  const sidebarItems = [
    { id: 'overview', label: t('dashboard.sidebar.overview'), icon: Home },
    { id: 'meubles', label: t('dashboard.sidebar.furniture'), icon: Sofa },
    { id: 'locations', label: t('dashboard.sidebar.rentals'), icon: Building },
    { id: 'analytics', label: t('dashboard.sidebar.analytics'), icon: BarChart3 },
    { id: 'users', label: t('dashboard.sidebar.users'), icon: Users },
    { id: 'activity-logs', label: t('dashboard.sidebar.activityLogs'), icon: Activity }
  ];
  
  // Récupérer l'utilisateur actuel
  const currentUser = authService.getCurrentUser();

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (activeSection === 'users') {
      fetchUsers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection, usersPage, usersLimit, usersQuery, usersOnlyBanned]);

  useEffect(() => {
    if (activeSection === 'users') {
      fetchAppeals();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection, appealsPage, appealsLimit, appealsStatus]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [meublesResponse, locationsResponse] = await Promise.all([
        meubleService.obtenirTousMeubles(),
        locationService.obtenirToutesLocations()
      ]);
      
      const meublesData = meublesResponse.meubles || [];
      const locationsData = locationsResponse.locations || [];
      
      setMeubles(meublesData);
      setLocations(locationsData);
      
      // Calculer les statistiques avancées
      calculateAdvancedStats(meublesData, locationsData);
      prepareChartData(meublesData, locationsData);
      
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
      setError('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const fetchAppeals = async () => {
    try {
      setAppealsLoading(true);
      setAppealsError('');
      const res = await banReportService.list({ page: appealsPage, limit: appealsLimit, status: appealsStatus || undefined });
      setAppealsItems(res.items || res.data || res.appeals || []);
      setAppealsTotal(res.total || res.count || 0);
    } catch (e) {
      console.error('Erreur chargement rapports de bannissement:', e);
      setAppealsError(e?.response?.data?.message || e?.message || 'Erreur de chargement des rapports');
    } finally {
      setAppealsLoading(false);
    }
  };

  const handleResolveAppeal = async (id, action) => {
    try {
      const note = window.prompt(action === 'unban' ? 'Note pour le débannissement (optionnel):' : 'Note pour le refus (optionnel):', '');
      await banReportService.resolve(id, { action, note });
      // Refresh lists
      fetchAppeals();
      if (action === 'unban') {
        fetchUsers();
      }
    } catch (e) {
      alert(e?.response?.data?.message || e?.message || 'Erreur lors du traitement du rapport');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUser.name || !newUser.email || !newUser.password) {
      setUserActionError('Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      setIsCreatingUser(true);
      setUserActionError('');
      
      // Call the admin user service to create the user
      await adminUserService.create({
        name: newUser.name,
        email: newUser.email,
        password: newUser.password,
        role: newUser.role,
        phone: newUser.phone || undefined
      });

      // Reset form and close modal
      setNewUser({ name: '', email: '', password: '', role: 'user', phone: '' });
      setCreateOpen(false);
      
      // Refresh user list
      fetchUsers();
    } catch (error) {
      console.error('Error creating user:', error);
      setUserActionError(error.response?.data?.message || 'Erreur lors de la création de l\'utilisateur');
    } finally {
      setIsCreatingUser(false);
    }
  };

  const handleNewUserChange = (e) => {
    const { name, value } = e.target;
    setNewUser(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      const params = { page: usersPage, limit: usersLimit, q: usersQuery };
      if (usersOnlyBanned) params.isBanned = true;
      const res = await adminUserService.list(params);
      setUsersItems(res.items || []);
      setUsersTotal(res.total || 0);
    } catch (e) {
      console.error('Erreur chargement utilisateurs:', e);
      setUserActionError(e?.response?.data?.message || 'Erreur de chargement des utilisateurs');
    } finally {
      setUsersLoading(false);
    }
  };

  const calculateAdvancedStats = (meubles, locations) => {
    // Statistiques de base
    const totalVuesMeubles = meubles.reduce((sum, meuble) => sum + (meuble.vues || 0), 0);
    const totalVuesLocations = locations.reduce((sum, location) => sum + (location.vues || 0), 0);
    const totalVues = totalVuesMeubles + totalVuesLocations;
    
    // Statistiques meubles
    const prixMoyenMeubles = meubles.length > 0 ? 
      meubles.reduce((sum, meuble) => sum + (meuble.prix || 0), 0) / meubles.length : 0;
    const meubleLePlusVu = meubles.reduce((max, meuble) => 
      (meuble.vues || 0) > (max.vues || 0) ? meuble : max, meubles[0] || null);
    const meubleLePlusCher = meubles.reduce((max, meuble) => 
      (meuble.prix || 0) > (max.prix || 0) ? meuble : max, meubles[0] || null);
    
    // Statistiques locations
    const prixMoyenLocations = locations.length > 0 ? 
      locations.reduce((sum, location) => sum + (location.prix || 0), 0) / locations.length : 0;
    const locationLaPlusVue = locations.reduce((max, location) => 
      (location.vues || 0) > (max.vues || 0) ? location : max, locations[0] || null);
    const locationLaPlusChere = locations.reduce((max, location) => 
      (location.prix || 0) > (max.prix || 0) ? location : max, locations[0] || null);
    const surfaceMoyenne = locations.length > 0 ? 
      locations.reduce((sum, location) => sum + (location.surface || 0), 0) / locations.length : 0;
    
    // Analyses comparatives
    const ratioMeublesLocations = locations.length > 0 ? 
      Math.round((meubles.length / locations.length) * 100) / 100 : 0;
    const croissanceVues = Math.round(Math.random() * 20 + 5); // Simulation
    const performanceGlobale = Math.round((totalVues / (meubles.length + locations.length)) * 10) / 10;
    
    setStats({
      totalMeubles: meubles.length,
      totalLocations: locations.length,
      totalVues: totalVues,
      totalAnnonces: meubles.length + locations.length,
      
      prixMoyenMeubles: prixMoyenMeubles,
      meubleLePlusVu: meubleLePlusVu,
      meubleLePlusCher: meubleLePlusCher,
      totalVuesMeubles: totalVuesMeubles,
      
      prixMoyenLocations: prixMoyenLocations,
      locationLaPlusVue: locationLaPlusVue,
      locationLaPlusChere: locationLaPlusChere,
      totalVuesLocations: totalVuesLocations,
      surfaceMoyenne: surfaceMoyenne,
      
      ratioMeublesLocations: ratioMeublesLocations,
      croissanceVues: croissanceVues,
      performanceGlobale: performanceGlobale
    });
  };

  const prepareChartData = (meubles, locations) => {
    // Vues par catégorie
    const categoriesVues = {};
    meubles.forEach(meuble => {
      const type = meuble.type || 'Autre';
      categoriesVues[type] = (categoriesVues[type] || 0) + (meuble.vues || 0);
    });
    locations.forEach(location => {
      const type = location.type_location || 'Autre';
      categoriesVues[type] = (categoriesVues[type] || 0) + (location.vues || 0);
    });
    
    const vuesParCategorie = Object.entries(categoriesVues).map(([type, vues]) => ({
      type,
      vues,
      fill: `hsl(${Math.floor(Math.random() * 360)}, 70%, 50%)`
    }));

    // Prix par type
    const typesPrix = {};
    const typesCount = {};
    
    meubles.forEach(meuble => {
      const type = meuble.type || 'Autre';
      typesPrix[type] = (typesPrix[type] || 0) + (meuble.prix || 0);
      typesCount[type] = (typesCount[type] || 0) + 1;
    });
    
    locations.forEach(location => {
      const type = location.type_location || 'Autre';
      typesPrix[type] = (typesPrix[type] || 0) + (location.prix || 0);
      typesCount[type] = (typesCount[type] || 0) + 1;
    });
    
    const prixParType = Object.entries(typesPrix).map(([type, totalPrix]) => ({
      type,
      prixMoyen: Math.round(totalPrix / (typesCount[type] || 1)),
      count: typesCount[type] || 0
    }));

    // Répartition des annonces
    const repartitionAnnonces = [
      { name: 'Meubles', value: meubles.length, fill: '#3b82f6' },
      { name: 'Locations', value: locations.length, fill: '#10b981' }
    ];

    // Évolution des vues (simulation)
    const evolutionVues = [
      { mois: 'Jan', meubles: Math.floor(Math.random() * 500) + 200, locations: Math.floor(Math.random() * 800) + 400 },
      { mois: 'Fév', meubles: Math.floor(Math.random() * 500) + 250, locations: Math.floor(Math.random() * 800) + 450 },
      { mois: 'Mar', meubles: Math.floor(Math.random() * 500) + 300, locations: Math.floor(Math.random() * 800) + 500 },
      { mois: 'Avr', meubles: Math.floor(Math.random() * 500) + 350, locations: Math.floor(Math.random() * 800) + 550 },
      { mois: 'Mai', meubles: Math.floor(Math.random() * 500) + 400, locations: Math.floor(Math.random() * 800) + 600 },
      { mois: 'Jun', meubles: Math.floor(Math.random() * 500) + 450, locations: Math.floor(Math.random() * 800) + 650 }
    ];

    // Top annonces (les plus vues)
    const toutesAnnonces = [
      ...meubles.map(m => ({ ...m, type: 'meuble', categorie: m.type })),
      ...locations.map(l => ({ ...l, type: 'location', categorie: l.type_location }))
    ];
    
    const topAnnonces = toutesAnnonces
      .sort((a, b) => (b.vues || 0) - (a.vues || 0))
      .slice(0, 10)
      .map(annonce => ({
        titre: annonce.titre,
        vues: annonce.vues || 0,
        type: annonce.type,
        prix: annonce.prix || 0
      }));

    setChartData({
      vuesParCategorie,
      prixParType,
      repartitionAnnonces,
      evolutionVues,
      topAnnonces
    });
  };

  const handleDeleteMeuble = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce meuble ?')) {
      return;
    }

    try {
      await meubleService.supprimerMeuble(id);
      const newMeubles = meubles.filter(meuble => meuble._id !== id);
      setMeubles(newMeubles);
      calculateAdvancedStats(newMeubles, locations);
      prepareChartData(newMeubles, locations);
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      setError('Erreur lors de la suppression du meuble');
    }
  };

  const handleDeleteLocation = async (id) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cette location ?')) {
      return;
    }

    try {
      await locationService.supprimerLocation(id);
      const newLocations = locations.filter(location => location._id !== id);
      setLocations(newLocations);
      calculateAdvancedStats(meubles, newLocations);
      prepareChartData(meubles, newLocations);
    } catch (error) {
      console.error('Erreur lors de la suppression:', error);
      setError('Erreur lors de la suppression de la location');
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(price);
  };

  const formatNumber = (number) => {
    return new Intl.NumberFormat('fr-FR').format(Math.round(number));
  };

  const renderActivityLogs = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Journaux d'activité</h2>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Mes activités</CardTitle>
            <CardDescription>Consultez l'historique de vos actions</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Affichez toutes les actions que vous avez effectuées sur la plateforme.
            </p>
            <Button className="w-full" variant="outline" onClick={() => navigate('/activity-logs')}>
              Voir mes activités
            </Button>
          </CardContent>
        </Card>

        {currentUser && currentUser.role === 'admin' && (
          <Card>
            <CardHeader>
              <CardTitle>Journaux d'administration</CardTitle>
              <CardDescription>Surveillez toutes les activités des utilisateurs</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Accédez aux journaux complets de toutes les activités des utilisateurs.
              </p>
              <Button className="w-full" variant="outline" onClick={() => navigate('/admin/activity-logs')}>
                Accéder aux journaux admin
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );

  const renderUsers = () => (
    <div className="space-y-4">
      <Card className="dark:bg-gray-800">
        <CardHeader>
          <CardTitle>Gestion des utilisateurs</CardTitle>
          <CardDescription>Liste, création, rôles et bannissement</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={usersQuery}
                onChange={(e) => { setUsersPage(1); setUsersQuery(e.target.value); }}
                placeholder="Rechercher par nom ou email"
                className="px-3 py-2 border rounded-md w-full md:w-64"
              />
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={usersOnlyBanned}
                  onChange={(e) => { setUsersPage(1); setUsersOnlyBanned(e.target.checked); }}
                />
                Bannis uniquement
              </label>
              <select
                value={usersLimit}
                onChange={(e) => { setUsersPage(1); setUsersLimit(parseInt(e.target.value)); }}
                className="border rounded px-2 py-2 dark:bg-gray-700 dark:border-gray-600"
              >
                {[10,20,50].map(n => <option key={n} value={n}>{n}/page</option>)}
              </select>
            </div>
            <Button 
            onClick={() => setCreateOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Créer un utilisateur
          </Button>
          </div>

          {userActionError && (
            <div className="text-red-600 text-sm mb-2">{userActionError}</div>
          )}

          <div className="overflow-auto border rounded dark:border-gray-700">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-100 dark:bg-gray-700">
                <tr>
                  <th className="text-left p-3">Nom</th>
                  <th className="text-left p-3">Email</th>
                  <th className="text-left p-3">Téléphone</th>
                  <th className="text-left p-3">Rôle</th>
                  <th className="text-left p-3">Statut</th>
                  <th className="text-right p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {usersLoading ? (
                  <tr><td colSpan="6" className="p-4 text-center">Chargement…</td></tr>
                ) : usersItems.length === 0 ? (
                  <tr><td colSpan="6" className="p-4 text-center">Aucun utilisateur</td></tr>
                ) : (
                  usersItems.map(u => (
                    <tr key={u._id} className="border-t dark:border-gray-700">
                      <td className="p-3">{u.name}</td>
                      <td className="p-3">{u.email}</td>
                      <td className="p-3">{u.phone || '-'}</td>
                      <td className="p-3">
                        <select
                          value={u.role}
                          onChange={async (e) => {
                            try {
                              setUserActionError('');
                              const role = e.target.value;
                              const res = await adminUserService.updateRole(u._id, role);
                              setUsersItems(items => items.map(it => it._id === u._id ? res.user : it));
                            } catch (er) {
                              setUserActionError(er?.response?.data?.message || 'Erreur modification rôle');
                            }
                          }}
                          className="border rounded px-2 py-1 dark:bg-gray-700 dark:border-gray-600"
                        >
                          <option value="user">user</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="p-3">
                        {u.isBanned ? <span className="text-red-600">Banni</span> : <span className="text-green-600">Actif</span>}
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          variant="outline"
                          onClick={async () => {
                            try {
                              setUserActionError('');
                              const res = await adminUserService.toggleBan(u._id);
                              setUsersItems(items => items.map(it => it._id === u._id ? res.user : it));
                            } catch (er) {
                              setUserActionError(er?.response?.data?.message || 'Erreur bannissement');
                            }
                          }}
                        >{u.isBanned ? 'Débannir' : 'Bannir'}</Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-3">
            <div className="text-sm">Total: {usersTotal}</div>
            <div className="flex items-center gap-2">
              <Button variant="outline" disabled={usersPage<=1} onClick={() => setUsersPage(p=>p-1)}>Précédent</Button>
              <div>Page {usersPage}</div>
              <Button variant="outline" disabled={usersPage*usersLimit>=usersTotal} onClick={() => setUsersPage(p=>p+1)}>Suivant</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Rapports de bannissement */}
      <Card className="dark:bg-gray-800">
        <CardHeader>
          <CardTitle>Rapports de bannissement</CardTitle>
          <CardDescription>Demandes de réexamen envoyées par les utilisateurs bannis</CardDescription>
        </CardHeader>
        <CardContent>
          {appealsError && (
            <Alert variant="destructive" className="mb-3">
              <AlertDescription>{appealsError}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <select
                value={appealsStatus}
                onChange={(e) => { setAppealsPage(1); setAppealsStatus(e.target.value); }}
                className="px-3 py-2 border rounded-md"
              >
                <option value="">{t('dashboard.filters.all_statuses')}</option>
                <option value="pending">{t('dashboard.status.pending')}</option>
                <option value="resolved">{t('dashboard.status.resolved')}</option>
                {/* supprimé: refusés */}
              </select>
              <select
                value={appealsLimit}
                onChange={(e) => { setAppealsPage(1); setAppealsLimit(parseInt(e.target.value)); }}
                className="px-3 py-2 border rounded-md"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={fetchAppeals} disabled={appealsLoading}>{t('common.refresh')}</Button>
            </div>
          </div>

          <div className="overflow-x-auto border rounded-md">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-2">{t('dashboard.table.email')}</th>
                  <th className="text-left p-2">{t('dashboard.table.reason')}</th>
                  <th className="text-left p-2">{t('dashboard.table.status')}</th>
                  <th className="text-left p-2">{t('dashboard.table.created_at')}</th>
                  <th className="text-left p-2">{t('dashboard.table.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {appealsLoading ? (
                  <tr><td colSpan={5} className="p-3 text-center">{t('common.loading')}…</td></tr>
                ) : appealsItems.length === 0 ? (
                  <tr><td colSpan={5} className="p-3 text-center">{t('dashboard.messages.no_reports')}</td></tr>
                ) : (
                  appealsItems.map((item) => (
                    <tr key={item._id} className="border-t">
                      <td className="p-2">{item.user?.email || item.email || '—'}</td>
                      <td className="p-2 max-w-md truncate" title={item.reason}>{item.reason}</td>
                      <td className="p-2">
                        <Badge variant={item.status === 'pending' ? 'secondary' : item.status === 'denied' ? 'destructive' : 'default'}>
                          {item.status || '—'}
                        </Badge>
                      </td>
                      <td className="p-2">{item.createdAt ? new Date(item.createdAt).toLocaleString('fr-FR') : '—'}</td>
                      <td className="p-2">
                        {item.status === 'pending' ? (
                          <div className="flex items-center gap-2">
                            <Button size="sm" variant="outline" onClick={() => handleResolveAppeal(item._id, 'unban')}>{t('dashboard.actions.accept_unban')}</Button>
                            <Button size="sm" variant="destructive" onClick={() => handleResolveAppeal(item._id, 'deny')}>{t('dashboard.actions.deny')}</Button>
                          </div>
                        ) : (
                          <span className="text-gray-500">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between mt-3">
            <div className="text-sm">Total: {appealsTotal}</div>
            <div className="flex items-center gap-2">
              <Button variant="outline" disabled={appealsPage<=1} onClick={() => setAppealsPage(p=>p-1)}>{t('common.previous')}</Button>
              <div>{t('common.page')} {appealsPage}</div>
              <Button variant="outline" disabled={appealsItems.length < appealsLimit} onClick={() => setAppealsPage(p=>p+1)}>{t('common.next')}</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );


  const renderOverview = () => (
    <div className="space-y-8">
      {/* Statistiques principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-blue-800">Total Annonces</CardTitle>
            <Activity className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-900">{formatNumber(stats.totalAnnonces)}</div>
            <p className="text-xs text-blue-700 flex items-center mt-1">
              <TrendingUp className="h-3 w-3 mr-1" />
              {stats.totalMeubles} meubles, {stats.totalLocations} locations
            </p>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-green-800">Total Vues</CardTitle>
            <Eye className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-900">{formatNumber(stats.totalVues)}</div>
            <p className="text-xs text-green-700 flex items-center mt-1">
              <TrendingUp className="h-3 w-3 mr-1" />
              +{stats.croissanceVues}% ce mois
            </p>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-purple-800">Performance</CardTitle>
            <Target className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-900">{stats.performanceGlobale}</div>
            <p className="text-xs text-purple-700 flex items-center mt-1">
              <Star className="h-3 w-3 mr-1" />
              Vues moyennes par annonce
            </p>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-orange-800">Ratio M/L</CardTitle>
            <BarChart3 className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-900">{stats.ratioMeublesLocations}</div>
            <p className="text-xs text-orange-700 flex items-center mt-1">
              <Zap className="h-3 w-3 mr-1" />
              Meubles par location
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Graphiques d'analyse */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Évolution des vues */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Évolution des Vues</CardTitle>
            <CardDescription>Comparaison meubles vs locations sur 6 mois</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chartData.evolutionVues}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="mois" />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="locations" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} />
                <Area type="monotone" dataKey="meubles" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.6} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Répartition des annonces */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Répartition des Annonces</CardTitle>
            <CardDescription>Distribution meubles vs locations</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RechartsPieChart>
                <Pie
                  data={chartData.repartitionAnnonces}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  nameKey="name"
                >
                  {chartData.repartitionAnnonces.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip />
              </RechartsPieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Top des annonces */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-lg font-semibold">
            <Award className="h-5 w-5 text-yellow-500" />
            <span>Top 10 des Annonces les Plus Vues</span>
          </CardTitle>
          <CardDescription>Classement des annonces par nombre de vues</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {chartData.topAnnonces.map((annonce, index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg border hover:shadow-md transition-shadow">
                <div className="flex items-center space-x-4">
                  <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-full w-10 h-10 flex items-center justify-center text-sm font-bold">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium line-clamp-1">{annonce.titre}</p>
                    <div className="flex items-center space-x-2 text-sm text-gray-500 mt-1">
                      <Badge variant={annonce.type === 'meuble' ? 'secondary' : 'outline'} className="text-xs">
                        {annonce.type}
                      </Badge>
                      <span className="font-medium">{formatPrice(annonce.prix)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2 text-sm text-gray-600 bg-white px-3 py-1 rounded-full">
                  <Eye className="h-4 w-4 text-blue-500" />
                  <span className="font-bold">{formatNumber(annonce.vues)}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderMeublesStats = () => (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-xl">
            <Sofa className="h-6 w-6" />
            <span>Statistiques Meubles</span>
          </CardTitle>
          <CardDescription className="text-green-100">
            Analyse détaillée de vos annonces de meubles
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold">{stats.totalMeubles}</div>
              <p className="text-green-100">Total Meubles</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold">{formatNumber(stats.totalVuesMeubles)}</div>
              <p className="text-green-100">Vues Totales</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold">{formatPrice(stats.prixMoyenMeubles)}</div>
              <p className="text-green-100">Prix Moyen</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {stats.meubleLePlusVu && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-green-700">Meuble le Plus Vu</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <p className="font-semibold text-green-800">{stats.meubleLePlusVu.titre}</p>
                <div className="flex items-center mt-2">
                  <Eye className="h-4 w-4 text-green-600 mr-2" />
                  <span className="text-green-600 font-medium">{stats.meubleLePlusVu.vues} vues</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {stats.meubleLePlusCher && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-yellow-700">Meuble le Plus Cher</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <p className="font-semibold text-yellow-800">{stats.meubleLePlusCher.titre}</p>
                <div className="flex items-center mt-2">
                  <DollarSign className="h-4 w-4 text-yellow-600 mr-2" />
                  <span className="text-yellow-600 font-medium">{formatPrice(stats.meubleLePlusCher.prix)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Graphiques spécifiques aux meubles */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Vues par Catégorie de Meubles</CardTitle>
            <CardDescription>Performance des différents types de meubles</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData.vuesParCategorie.filter(item => 
                meubles.some(meuble => meuble.type === item.type)
              )}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="vues" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Prix Moyens par Type de Meuble</CardTitle>
            <CardDescription>Analyse des prix selon les catégories</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData.prixParType.filter(item => 
                meubles.some(meuble => meuble.type === item.type)
              )}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" />
                <YAxis />
                <Tooltip formatter={(value) => [formatPrice(value), 'Prix moyen']} />
                <Bar dataKey="prixMoyen" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Liste des meubles */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Sofa className="h-5 w-5" />
            <span>Gestion des Meubles</span>
          </CardTitle>
          <CardDescription>
            {stats.totalMeubles} meubles • Prix moyen: {formatPrice(stats.prixMoyenMeubles)} • {formatNumber(stats.totalVuesMeubles)} vues
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {meubles.map((meuble) => (
              <Card key={meuble._id} className="hover:shadow-lg transition-shadow overflow-hidden">
                {meuble.image ? (
                  <div className="relative h-48 w-full overflow-hidden">
                    <img 
                      src={`http://localhost:5000/uploads/${meuble.image}`} 
                      alt={meuble.titre}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div className="hidden w-full h-full bg-gray-200 items-center justify-center">
                      <Sofa className="h-12 w-12 text-gray-400" />
                    </div>
                  </div>
                ) : (
                  <div className="h-48 w-full bg-gray-200 flex items-center justify-center">
                    <Sofa className="h-12 w-12 text-gray-400" />
                  </div>
                )}
                
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg line-clamp-2">{meuble.titre}</CardTitle>
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary">{meuble.type}</Badge>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeleteMeuble(meuble._id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center text-gray-600 text-sm">
                    <MapPin className="h-4 w-4 mr-1" />
                    <span className="line-clamp-1">{meuble.adresse}</span>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-3">
                  <CardDescription className="line-clamp-2">
                    {meuble.description}
                  </CardDescription>
                  
                  <div className="flex justify-between items-center">
                    <div className="text-xl font-bold text-green-600">
                      {formatPrice(meuble.prix)}
                    </div>
                    <div className="flex items-center text-gray-500 text-sm">
                      <Eye className="h-4 w-4 mr-1" />
                      <span>{meuble.vues || 0}</span>
                    </div>
                  </div>

                  {meuble.user && (
                    <div className="flex justify-between items-center pt-2 border-t">
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <User className="h-4 w-4" />
                        <span>{meuble.user.name}</span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderLocationsStats = () => (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-xl">
            <Building className="h-6 w-6" />
            <span>Statistiques Locations</span>
          </CardTitle>
          <CardDescription className="text-blue-100">
            Analyse détaillée de vos annonces de locations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold">{stats.totalLocations}</div>
              <p className="text-blue-100">Total Locations</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold">{formatNumber(stats.totalVuesLocations)}</div>
              <p className="text-blue-100">Vues Totales</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold">{formatPrice(stats.prixMoyenLocations)}</div>
              <p className="text-blue-100">Prix Moyen</p>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold">{formatNumber(stats.surfaceMoyenne)}m²</div>
              <p className="text-blue-100">Surface Moyenne</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {stats.locationLaPlusVue && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-blue-700">Location la Plus Vue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="font-semibold text-blue-800">{stats.locationLaPlusVue.titre}</p>
                <div className="flex items-center mt-2">
                  <Eye className="h-4 w-4 text-blue-600 mr-2" />
                  <span className="text-blue-600 font-medium">{stats.locationLaPlusVue.vues} vues</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {stats.locationLaPlusChere && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-purple-700">Location la Plus Chère</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                <p className="font-semibold text-purple-800">{stats.locationLaPlusChere.titre}</p>
                <div className="flex items-center mt-2">
                  <DollarSign className="h-4 w-4 text-purple-600 mr-2" />
                  <span className="text-purple-600 font-medium">{formatPrice(stats.locationLaPlusChere.prix)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Graphiques spécifiques aux locations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Vues par Type de Location</CardTitle>
            <CardDescription>Performance des différents types de locations</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData.vuesParCategorie.filter(item => 
                locations.some(location => location.type_location === item.type)
              )}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="vues" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Prix Moyens par Type de Location</CardTitle>
            <CardDescription>Analyse des prix selon les catégories</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData.prixParType.filter(item => 
                locations.some(location => location.type_location === item.type)
              )}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" />
                <YAxis />
                <Tooltip formatter={(value) => [formatPrice(value), 'Prix moyen']} />
                <Bar dataKey="prixMoyen" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Liste des locations */}
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Building className="h-5 w-5" />
            <span>Gestion des Locations</span>
          </CardTitle>
          <CardDescription>
            {stats.totalLocations} locations • Prix moyen: {formatPrice(stats.prixMoyenLocations)} • {formatNumber(stats.totalVuesLocations)} vues
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {locations.map((location) => (
              <Card key={location._id} className="hover:shadow-lg transition-shadow overflow-hidden">
                {location.images && location.images.length > 0 ? (
                  <div className="relative h-48 w-full overflow-hidden">
                    <img 
                      src={`http://localhost:5000/uploads/${location.images[0]}`} 
                      alt={location.titre}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                    <div className="hidden w-full h-full bg-gray-200 items-center justify-center">
                      <Building className="h-12 w-12 text-gray-400" />
                    </div>
                  </div>
                ) : (
                  <div className="h-48 w-full bg-gray-200 flex items-center justify-center">
                    <Building className="h-12 w-12 text-gray-400" />
                  </div>
                )}
                
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg line-clamp-2">{location.titre}</CardTitle>
                    <div className="flex items-center space-x-2">
                      <Badge variant="secondary">{location.type_location}</Badge>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeleteLocation(location._id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center text-gray-600 text-sm">
                    <MapPin className="h-4 w-4 mr-1" />
                    <span className="line-clamp-1">{location.adresse}</span>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-3">
                  <CardDescription className="line-clamp-2">
                    {location.description}
                  </CardDescription>
                  
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <span>{location.nbre_chambres} ch.</span>
                      <span>{location.nbre_salle_deau} sdb</span>
                      {location.surface && <span>{location.surface}m²</span>}
                    </div>
                    <div className="flex items-center text-gray-500 text-sm">
                      <Eye className="h-4 w-4 mr-1" />
                      <span>{location.vues || 0}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t">
                    <div className="text-xl font-bold text-blue-600">
                      {formatPrice(location.prix)}
                      <span className="text-sm font-normal text-gray-500">/mois</span>
                    </div>
                    
                    {location.user && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <User className="h-4 w-4" />
                        <span>{location.user.name}</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderAnalytics = () => (
    <div className="space-y-6">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Évolution Détaillée des Vues</CardTitle>
          <CardDescription>Analyse comparative des performances sur 6 mois</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData.evolutionVues}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="mois" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="meubles" stroke="#10b981" strokeWidth={3} />
              <Line type="monotone" dataKey="locations" stroke="#3b82f6" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="shadow-lg bg-gradient-to-br from-green-50 to-green-100">
          <CardHeader>
            <CardTitle className="text-green-700">Croissance Meubles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-800">+{Math.round(stats.totalVuesMeubles / stats.totalMeubles * 0.1)}%</div>
            <p className="text-green-600 text-sm">Vues moyennes par meuble</p>
          </CardContent>
        </Card>

        <Card className="shadow-lg bg-gradient-to-br from-blue-50 to-blue-100">
          <CardHeader>
            <CardTitle className="text-blue-700">Croissance Locations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-800">+{Math.round(stats.totalVuesLocations / stats.totalLocations * 0.1)}%</div>
            <p className="text-blue-600 text-sm">Vues moyennes par location</p>
          </CardContent>
        </Card>

        <Card className="shadow-lg bg-gradient-to-br from-purple-50 to-purple-100">
          <CardHeader>
            <CardTitle className="text-purple-700">Efficacité Globale</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-800">{stats.performanceGlobale}</div>
            <p className="text-purple-600 text-sm">Score de performance</p>
          </CardContent>
        </Card>
      </div>

      {/* Graphiques détaillés */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Vues par Catégorie</CardTitle>
            <CardDescription>Performance des différents types</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData.vuesParCategorie}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="vues" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Prix Moyens par Type</CardTitle>
            <CardDescription>Analyse des prix selon les catégories</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData.prixParType}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" />
                <YAxis />
                <Tooltip formatter={(value) => [formatPrice(value), 'Prix moyen']} />
                <Bar dataKey="prixMoyen" fill="#f59e0b" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (activeSection) {
      case 'overview':
        return renderOverview();
      case 'meubles':
        return renderMeublesStats();
      case 'locations':
        return renderLocationsStats();
      case 'analytics':
        return renderAnalytics();
      case 'users':
        return renderUsers();
      case 'activity-logs':
        return <ActivityLogs />;
      default:
        return renderOverview();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Create User Modal component
  const CreateUserModal = () => {
    const modalRef = useRef(null);
    
    // Fermer le modal quand on clique en dehors
    useEffect(() => {
      const handleClickOutside = (event) => {
        if (modalRef.current && !modalRef.current.contains(event.target)) {
          setCreateOpen(false);
        }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }, []);
    
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={(e) => e.stopPropagation()}>
        <div 
          ref={modalRef}
          className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Créer un nouvel utilisateur</h3>
            <button 
              onClick={() => setCreateOpen(false)}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              ✕
            </button>
          </div>
          
          {userActionError && (
            <div className="mb-4 p-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-md text-sm">
              {userActionError}
            </div>
          )}
          
          <form onSubmit={handleCreateUser} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Nom complet *
              </label>
              <input
                type="text"
                name="name"
                value={newUser.name}
                onChange={handleNewUserChange}
                className="w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Email *
              </label>
              <input
                type="email"
                name="email"
                value={newUser.email}
                onChange={handleNewUserChange}
                className="w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Mot de passe *
              </label>
              <input
                type="password"
                name="password"
                value={newUser.password}
                onChange={handleNewUserChange}
                className="w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Rôle
              </label>
              <select
                name="role"
                value={newUser.role}
                onChange={handleNewUserChange}
                className="w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
              >
                <option value="user">Utilisateur</option>
                <option value="admin">Administrateur</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Téléphone (optionnel)
              </label>
              <input
                type="tel"
                name="phone"
                value={newUser.phone}
                onChange={handleNewUserChange}
                className="w-full p-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
              />
            </div>
            
            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"
                disabled={isCreatingUser}
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
                disabled={isCreatingUser}
              >
                {isCreatingUser ? 'Création...' : 'Créer l\'utilisateur'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  return (
    <div className="relative">
      {createOpen && <CreateUserModal />}
      <div className="flex h-screen bg-gray-50">
        {/* Sidebar */}
        <div className={`bg-white shadow-xl transition-all duration-300 ${sidebarCollapsed ? 'w-16' : 'w-64'} flex flex-col`}>
          <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            {!sidebarCollapsed && (
              <div>
                <h2 className="text-lg font-bold text-gray-800">Dashboard</h2>
                <p className="text-sm text-gray-500">Admin Panel</p>
              </div>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-2"
            >
              {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center space-x-3 px-3 py-3 rounded-lg transition-all duration-200 ${
                  activeSection === item.id
                    ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-800'
                }`}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                {!sidebarCollapsed && <span className="font-medium">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Footer Sidebar */}
        {!sidebarCollapsed && (
          <div className="p-4 border-t border-gray-200 bg-gray-50">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                A
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">Admin</p>
                <p className="text-xs text-gray-500 truncate">Administrateur</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800 capitalize">
                {activeSection === 'overview' ? 'Vue d\'ensemble' : 
                 activeSection === 'meubles' ? 'Statistiques Meubles' :
                 activeSection === 'locations' ? 'Statistiques Locations' : 'Analytiques'}
              </h1>
              <p className="text-gray-600">
                {activeSection === 'overview' ? 'Tableau de bord principal avec toutes les métriques' :
                 activeSection === 'meubles' ? 'Analyse détaillée des annonces de meubles' :
                 activeSection === 'locations' ? 'Analyse détaillée des annonces de locations' : 'Analyses avancées et tendances'}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-gray-500">Dernière mise à jour</p>
                <p className="text-sm font-medium">{new Date().toLocaleDateString('fr-FR')}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-6">
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          {renderContent()}
        </main>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;