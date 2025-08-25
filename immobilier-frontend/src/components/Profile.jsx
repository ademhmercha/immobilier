import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

// UI Components
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// Icons
import { 
  User, 
  Mail, 
  Phone, 
  Shield, 
  Lock,
  Eye,
  EyeOff,
  Activity,
  CheckCircle,
  AlertCircle,
  Clock
} from 'lucide-react';

// Services
import authService from '../services/authService';
import { getMyActivityLogs, getActionLabel } from '../services/activityLogService';

const Profile = () => {
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  // États pour l'édition du profil
  const [profileData, setProfileData] = useState({
    name: '',
    phone: ''
  });

  // États pour le changement de mot de passe
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // État pour les logs d'activité
  const [activityLogs, setActivityLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logsError, setLogsError] = useState('');

  const renderLogDetails = (log) => {
    if (!log.details) return null;
    
    try {
      const details = typeof log.details === 'string' 
        ? JSON.parse(log.details) 
        : log.details;

      // Si c'est une mise à jour, afficher les changements
      if (log.action.includes('UPDATE')) {
        return (
          <div className="space-y-2 mt-2">
            {Object.entries(details).map(([key, value]) => {
              if (!value || key === 'updatedBy') return null;
              
              if (value && typeof value === 'object' && ('from' in value || 'to' in value)) {
                return (
                  <div key={key} className="flex flex-wrap items-baseline">
                    <span className="font-medium text-gray-700 dark:text-gray-300 mr-1.5 capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}:
                    </span>
                    <div className="inline-flex items-center space-x-1.5">
                      <span className="line-through text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-1.5 py-0.5 rounded text-sm">
                        {value.from || 'vide'}
                      </span>
                      <span className="text-gray-400 dark:text-gray-500">→</span>
                      <span className="text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-1.5 py-0.5 rounded text-sm">
                        {value.to || 'vide'}
                      </span>
                    </div>
                  </div>
                );
              }
              
              return (
                <div key={key} className="flex flex-wrap">
                  <span className="font-medium text-gray-700 dark:text-gray-300 mr-1.5 capitalize">
                    {key.replace(/([A-Z])/g, ' $1').trim()}:
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">
                    {String(value)}
                  </span>
                </div>
              );
            })}
          </div>
        );
      }

      // Pour les créations, afficher les détails de manière simple
      if (log.action.includes('CREATE')) {
        return (
          <div className="space-y-2 mt-2">
            {Object.entries(details)
              .filter(([key]) => !['createdBy', 'updatedBy', '_id', '__v'].includes(key))
              .map(([key, value]) => (
                <div key={key} className="flex flex-wrap">
                  <span className="font-medium text-gray-700 dark:text-gray-300 mr-1.5 capitalize">
                    {key.replace(/([A-Z])/g, ' $1').trim()}:
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">
                    {String(value)}
                  </span>
                </div>
              ))}
          </div>
        );
      }

      // Pour les autres types de logs, afficher les détails bruts
      return (
        <div className="mt-2">
          <pre className="text-xs bg-gray-50 dark:bg-gray-800 p-3 rounded-md overflow-x-auto border border-gray-100 dark:border-gray-700">
            {JSON.stringify(details, null, 2)}
          </pre>
        </div>
      );
      
    } catch (e) {
      return (
        <div className="mt-2">
          <pre className="text-xs bg-gray-50 dark:bg-gray-800 p-3 rounded-md overflow-x-auto border border-gray-100 dark:border-gray-700">
            {typeof log.details === 'string' ? log.details : JSON.stringify(log.details)}
          </pre>
        </div>
      );
    }
  };
  

  const fetchActivityLogs = async () => {
    try {
      setLoadingLogs(true);
      setLogsError('');
      const response = await getMyActivityLogs();
      setActivityLogs(response.data);
    } catch (error) {
      console.error('Error fetching activity logs:', error);
      setLogsError('Impossible de charger les activités récentes');
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    const loadActivityLogs = async () => {
      try {
        setLoadingLogs(true);
        const logs = await getMyActivityLogs();
        setActivityLogs(logs);
      } catch (error) {
        setLogsError('Erreur lors du chargement de l\'activité');
        console.error('Error loading activity logs:', error);
      } finally {
        setLoadingLogs(false);
      }
    };

    loadActivityLogs();
  }, []);

  

  useEffect(() => {
    fetchProfile();
    fetchActivityLogs();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await authService.getProfile();
      setUser(response.user);
      setProfileData({
        name: response.user.name || '',
        phone: response.user.phone || ''
      });
    } catch (error) {
      console.error('Error loading profile:', error);
      setError(t('profile.error_loading_profile'));
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setMessage('');
    setError('');

    try {
      const response = await authService.updateProfile(profileData);
      setUser(response.user);
      setMessage(t('profile.profile_updated'));
      
      // Effacer le message après 3 secondes
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error updating profile:', error);
      setError(error.response?.data?.message || t('profile.error_updating_profile'));
    } finally {
      setUpdating(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setChangingPassword(true);
    setMessage('');
    setError('');

    // Validation côté client
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError(t('profile.passwords_dont_match'));
      setChangingPassword(false);
      return;
    }

    if (passwordData.newPassword.length < 6) {
      setError(t('profile.password_min_length'));
      setChangingPassword(false);
      return;
    }

    try {
      await authService.changePassword(passwordData);
      setMessage(t('profile.password_changed'));
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      
      // Effacer le message après 3 secondes
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error changing password:', error);
      setError(error.response?.data?.message || t('profile.error_changing_password'));
    } finally {
      setChangingPassword(false);
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('profile.title')}</h1>
        <p className="text-gray-600">{t('profile.profile_info')}</p>
      </div>

      {/* Messages d'alerte */}
      {message && (
        <Alert className="mb-6 border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">{message}</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert className="mb-6 border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="profile">
            <User className="w-4 h-4 mr-2" />
            {t('profile.profile')}
          </TabsTrigger>
          <TabsTrigger value="security">
            <Shield className="w-4 h-4 mr-2" />
            {t('profile.security')}
          </TabsTrigger>
          
          <TabsTrigger value="activity">
            <Activity className="w-4 h-4 mr-2" />
            Mon activité
          </TabsTrigger>
        </TabsList>

        {/* Onglet Profil */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <User className="h-5 w-5" />
                <span>{t('profile.profile_info')}</span>
              </CardTitle>
              <CardDescription>
                {t('profile.profile_info')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileUpdate} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Nom */}
                  <div className="space-y-2">
                    <Label htmlFor="name" className="flex items-center space-x-2">
                      <User className="h-4 w-4" />
                      <span>{t('profile.full_name')}</span>
                    </Label>
                    <Input
                      id="name"
                      type="text"
                      value={profileData.name}
                      onChange={(e) => setProfileData(prev => ({ ...prev, name: e.target.value }))}
                      placeholder={t('register.placeholder_full_name')}
                      required
                    />
                  </div>

                  {/* Email (lecture seule) */}
                  <div className="space-y-2">
                    <Label htmlFor="email" className="flex items-center space-x-2">
                      <Mail className="h-4 w-4" />
                      <span>{t('register.email')}</span>
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="bg-gray-50"
                    />
                    <p className="text-xs text-gray-500">
                      {t('profile.email_cannot_be_changed')}
                    </p>
                  </div>

                  {/* Téléphone */}
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="flex items-center space-x-2">
                      <Phone className="h-4 w-4" />
                      <span>{t('profile.phone')}</span>
                    </Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={profileData.phone}
                      onChange={(e) => setProfileData(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder={t('profile.phone_placeholder') || 'Votre numéro de téléphone'}
                    />
                  </div>

                  {/* Rôle (lecture seule) */}
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Shield className="h-4 w-4 text-gray-500" />
                      <span className="text-sm text-gray-600">{t('profile.role')}: {user?.role === 'admin' ? t('register.admin') : t('register.user')}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Input
                        id="role"
                        type="text"
                        value={user?.role === 'admin' ? t('register.admin') : t('register.user')}
                        disabled
                        className="bg-gray-50"
                      />
                      <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                        user?.role === 'admin' 
                          ? 'bg-yellow-100 text-yellow-800' 
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {user?.role === 'admin' ? t('navbar.admin') : t('navbar.user')}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button 
                    type="submit" 
                    disabled={updating}
                    className="w-full sm:w-auto"
                  >
                    {updating ? t('profile.saving') + '...' : t('profile.save_changes')}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        

        {/* Onglet Sécurité */}
        <TabsContent value="security">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Lock className="h-5 w-5" />
                <span>{t('profile.security')}</span>
              </CardTitle>
              <CardDescription>
                {t('profile.change_password')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePasswordChange} className="space-y-6">
                {/* Mot de passe actuel */}
                <div className="space-y-2">
                  <Label htmlFor="currentPassword" className="flex items-center space-x-2">
                    <Lock className="h-4 w-4" />
                    <span>{t('profile.current_password')}</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="currentPassword"
                      type={showPasswords.current ? "text" : "password"}
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
                      placeholder={t('profile.current_password_placeholder') || 'Votre mot de passe actuel'}
                      required
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => togglePasswordVisibility('current')}
                      aria-label={showPasswords.current ? t('profile.hide_password') : t('profile.show_password')}
                    >
                      {showPasswords.current ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Nouveau mot de passe */}
                <div className="space-y-2">
                  <Label htmlFor="newPassword">{t('profile.new_password')}</Label>
                  <div className="relative">
                    <Input
                      id="newPassword"
                      type={showPasswords.new ? "text" : "password"}
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                      placeholder={t('register.placeholder_password')}
                      required
                      minLength={6}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => togglePasswordVisibility('new')}
                    >
                      {showPasswords.new ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500">
                    {t('profile.password_min_length')}
                  </p>
                </div>

                {/* Confirmation du nouveau mot de passe */}
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">{t('profile.confirm_password')}</Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showPasswords.confirm ? "text" : "password"}
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                      placeholder={t('register.placeholder_confirm_password')}
                      required
                      minLength={6}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => togglePasswordVisibility('confirm')}
                    >
                      {showPasswords.confirm ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button 
                    type="submit" 
                    disabled={changingPassword}
                    className="flex items-center space-x-2"
                  >
                    <Lock className="h-4 w-4" />
                    <span>{changingPassword ? t('profile.updating_password') : t('profile.change_password_btn')}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Onglet Mon activité - Nouveau design */}
        <TabsContent value="activity" className="space-y-6">
          <Card className="shadow-sm border-0">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-800 rounded-t-lg">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
                  <Activity className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <CardTitle className="text-xl font-semibold text-gray-900 dark:text-white">
                    Activité récente
                  </CardTitle>
                  <CardDescription className="text-sm text-gray-500 dark:text-gray-400">
                    Historique détaillé de vos actions sur la plateforme
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loadingLogs ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-3"></div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Chargement de l'activité...</p>
                </div>
              ) : logsError ? (
                <div className="p-6">
                  <Alert variant="destructive" className="border-red-200 dark:border-red-900/50">
                    <AlertCircle className="h-5 w-5" />
                    <AlertDescription className="text-sm">
                      {logsError}
                    </AlertDescription>
                  </Alert>
                </div>
              ) : !Array.isArray(activityLogs) || activityLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                  <div className="rounded-full bg-gray-100 dark:bg-gray-800 p-4 mb-4">
                    <Activity className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">Aucune activité récente</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md">
                    Vos actions récentes apparaîtront ici pour vous aider à suivre votre activité.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {activityLogs.map((log, index) => {
                    const isError = log.status === 'ERROR';
                    const isUpdate = log.action.includes('UPDATE');
                    const isCreate = log.action.includes('CREATE');
                    
                    const getActionIcon = () => {
                      if (isError) return '❌';
                      if (isUpdate) return '🔄';
                      if (isCreate) return '✨';
                      return '📝';
                    };

                    const getActionColor = () => {
                      if (isError) return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
                      if (isUpdate) return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
                      if (isCreate) return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
                      return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
                    };

                    return (
                      <div 
                        key={log._id || index}
                        className="group hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors duration-200"
                      >
                        <div className="px-6 py-4">
                          <div className="flex items-start">
                            <div className={`flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center mr-3 mt-0.5 ${getActionColor()} transition-all duration-200 group-hover:scale-105`}>
                              <span className="text-lg">{getActionIcon()}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-2">
                                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                                    {getActionLabel(log.action)}
                                  </p>
                                  {isError && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                                      Erreur
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center text-xs text-gray-500 dark:text-gray-400">
                                  <Clock className="w-3.5 h-3.5 mr-1.5 flex-shrink-0" />
                                  <span>{format(new Date(log.createdAt), 'PPp', { locale: fr })}</span>
                                </div>
                              </div>
                              
                              {log.details && (
                                <div className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                                  {renderLogDetails(log)}
                                </div>
                              )}
                              
                              {log.user && (
                                <div className="mt-2 flex items-center text-xs text-gray-500 dark:text-gray-400">
                                  <span className="inline-flex items-center">
                                    <span className="mr-1">Par</span>
                                    <span className="font-medium text-gray-700 dark:text-gray-300">
                                      {log.user.name}
                                    </span>
                                    {log.user.role === 'admin' && (
                                      <span className="ml-1.5 px-1.5 py-0.5 text-xs rounded bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                                        Admin
                                      </span>
                                    )}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Profile;
