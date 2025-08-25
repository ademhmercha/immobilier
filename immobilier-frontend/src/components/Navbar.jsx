import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Home,
  Search,
  Plus,
  User,
  LogOut,
  Settings,
  Building,
  Sofa,
  MessageSquare,
  Languages,
  UserCircle,
  Bell,
  Sun,
  Moon
} from 'lucide-react';
import authService from '../services/authService';
import { useState } from 'react';
import NotificationsDropdown from './NotificationsDropdown';

const Navbar = ({ user, onLogout, unreadCount = 0, onNotificationsOpen }) => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const isAuthenticated = authService.isAuthenticated();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownOpenMobile, setDropdownOpenMobile] = useState(false);
  const isAdmin = authService.isAdmin();
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    onLogout();
  };

  const changeLanguage = (language) => {
    i18n.changeLanguage(language);
    // Appliquer la direction RTL pour l'arabe
    if (language === 'ar') {
      document.dir = 'rtl';
      document.documentElement.lang = 'ar';
    } else {
      document.dir = 'ltr';
      document.documentElement.lang = language;
    }
  };

  const toggleTheme = () => {
    const root = document.documentElement;
    const nextDark = !root.classList.contains('dark');
    if (nextDark) {
      root.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
    setIsDark(nextDark);
  };

  return (
    <nav className="bg-white shadow-lg border-b dark:bg-gray-800 dark:border-gray-700">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
         {/* Logo */}
<Link to="/" className="flex flex-col items-center space-y-1">
  <img 
    src="/image1.png" 
    alt="Logo" 
    className="h-12 w-12 object-contain"
  />
  <span className="text-sm font-bold text-gray-800">
    {t('navbar.immobilier_app')}
  </span>
</Link>


          {/* Navigation principale */}
          <div className="hidden md:flex items-center space-x-4">
            <Link
              to="/"
              className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/') 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Home className="h-4 w-4" />
              <span>{t('navbar.home')}</span>
            </Link>

            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors text-gray-600 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-300 dark:hover:text-white dark:hover:bg-gray-800"
              aria-label="Toggle theme"
              title={isDark ? 'Mode clair' : 'Mode sombre'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span className="hidden lg:inline">{isDark ? 'Clair' : 'Sombre'}</span>
            </button>

            {isAuthenticated && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen((v) => {
                      const next = !v;
                      if (next) onNotificationsOpen && onNotificationsOpen();
                      return next;
                    });
                  }}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <Bell className="h-4 w-4" />
                  <span>Notifications</span>
                  {unreadCount > 0 && (
                    <span className="ml-2 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-red-600 text-white min-w-[18px]">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <NotificationsDropdown open={dropdownOpen} onClose={() => setDropdownOpen(false)} />
              </div>
            )}

            <Link
              to="/rechercher-meubles"
              className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/rechercher-meubles') 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Sofa className="h-4 w-4" />
              <span>{t('navbar.furniture')}</span>
            </Link>

            <Link
              to="/rechercher-locations"
              className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive('/rechercher-locations') 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Search className="h-4 w-4" />
              <span>{t('navbar.rentals')}</span>
            </Link>

            {/* Chat Link */}
            {isAuthenticated && (
              <Link
                to="/chat"
                className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive('/chat') 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <MessageSquare className="h-4 w-4" />
                <span>{t('navbar.chat')}</span>
              </Link>
            )}
          </div>

          {/* Actions utilisateur */}
          <div className="flex items-center space-x-4">
            {/* Sélecteur de langue */}
            <div className="flex items-center space-x-2">
              <Languages className="h-4 w-4 text-gray-600" />
              <Select value={i18n.language} onValueChange={changeLanguage}>
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fr">FR</SelectItem>
                  <SelectItem value="en">EN</SelectItem>
                  <SelectItem value="ar">AR</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isAuthenticated ? (
              <>
                {/* Menu utilisateur connecté */}
                {!isAdmin && (
                  <>
                    <Link
                      to="/mes-annonces"
                      className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        isActive('/mes-annonces') 
                          ? 'bg-blue-100 text-blue-700' 
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                    >
                      <User className="h-4 w-4" />
                      <span className="hidden md:inline">{t('navbar.my_listings')}</span>
                    </Link>

                    <div className="relative group">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center space-x-1"
                      >
                        <Plus className="h-4 w-4" />
                        <span className="hidden md:inline">{t('navbar.add')}</span>
                      </Button>
                      
                      {/* Dropdown menu */}
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                        <div className="py-1">
                          <Link
                            to="/ajouter-meuble"
                            className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          >
                            <Sofa className="h-4 w-4" />
                            <span>{t('navbar.add_furniture')}</span>
                          </Link>
                          <Link
                            to="/ajouter-location"
                            className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          >
                            <Building className="h-4 w-4" />
                            <span>{t('navbar.add_rental')}</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* Menu admin */}
                {isAdmin && (
                  <Link
                    to="/dashboard"
                    className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive('/dashboard') 
                        ? 'bg-blue-100 text-blue-700' 
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                  >
                    <Settings className="h-4 w-4" />
                    <span className="hidden md:inline">{t('navbar.dashboard')}</span>
                  </Link>
                )}

                {/* Lien vers le profil */}
                <Link
                  to="/profile"
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive('/profile') 
                      ? 'bg-blue-100 text-blue-700' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <UserCircle className="h-4 w-4" />
                  <span className="hidden md:inline">Profil</span>
                </Link>

                {/* Informations utilisateur */}
                <div className="flex items-center space-x-2">
                  <div className="hidden lg:flex flex-col items-end">
                    <span className="text-sm font-medium text-gray-700">
                      {user?.user?.name || 'Utilisateur'}
                    </span>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      isAdmin 
                        ? 'bg-yellow-100 text-yellow-800' 
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {t(`navbar.${user?.user?.role || 'user'}`)}
                    </span>
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLogout}
                    className="flex items-center space-x-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden md:inline">{t('navbar.logout')}</span>
                  </Button>
                </div>
              </>
            ) : (
              <>
                {/* Menu utilisateur non connecté */}
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    {t('navbar.login')}
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">
                    {t('navbar.register')}
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Menu mobile */}
        <div className="md:hidden border-t pt-4 pb-4">
          <div className="flex flex-wrap gap-2">
            <Link
              to="/"
              className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium ${
                isActive('/') ? 'bg-blue-100 text-blue-700' : 'text-gray-600'
              }`}
            >
              <Home className="h-4 w-4" />
              <span>{t('navbar.home')}</span>
            </Link>
            
            <Link
              to="/rechercher-meubles"
              className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium ${
                isActive('/rechercher-meubles') ? 'bg-blue-100 text-blue-700' : 'text-gray-600'
              }`}
            >
              <Sofa className="h-4 w-4" />
              <span>{t('navbar.furniture')}</span>
            </Link>
            
            <Link
              to="/rechercher-locations"
              className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium ${
                isActive('/rechercher-locations') ? 'bg-blue-100 text-blue-700' : 'text-gray-600'
              }`}
            >
              <Search className="h-4 w-4" />
              <span>{t('navbar.rentals')}</span>
            </Link>

            {/* Chat Link (Mobile) */}
            {isAuthenticated && (
              <Link
                to="/chat"
                className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium ${
                  isActive('/chat') ? 'bg-blue-100 text-blue-700' : 'text-gray-600'
                }`}
              >
                <MessageSquare className="h-4 w-4" />
                <span>{t('navbar.chat')}</span>
              </Link>
            )}

            {/* Notifications (Mobile) */}
            {isAuthenticated && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpenMobile((v) => {
                      const next = !v;
                      if (next) onNotificationsOpen && onNotificationsOpen();
                      return next;
                    });
                  }}
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium ${
                    'text-gray-600'
                  }`}
                >
                  <Bell className="h-4 w-4" />
                  <span>Notifications</span>
                  {unreadCount > 0 && (
                    <span className="ml-2 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-red-600 text-white min-w-[18px]">
                      {unreadCount}
                    </span>
                  )}
                </button>
                <NotificationsDropdown open={dropdownOpenMobile} onClose={() => setDropdownOpenMobile(false)} />
              </div>
            )}

            {/* Profil Link (Mobile) */}
            {isAuthenticated && (
              <Link
                to="/profile"
                className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium ${
                  isActive('/profile') ? 'bg-blue-100 text-blue-700' : 'text-gray-600'
                }`}
              >
                <UserCircle className="h-4 w-4" />
                <span>Profil</span>
              </Link>
            )}

            {isAuthenticated && !isAdmin && (
              <>
                <Link
                  to="/mes-annonces"
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium ${
                    isActive('/mes-annonces') ? 'bg-blue-100 text-blue-700' : 'text-gray-600'
                  }`}
                >
                  <User className="h-4 w-4" />
                  <span>{t('navbar.my_listings')}</span>
                </Link>
                
                <Link
                  to="/ajouter-meuble"
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium ${
                    isActive('/ajouter-meuble') ? 'bg-blue-100 text-blue-700' : 'text-gray-600'
                  }`}
                >
                  <Plus className="h-4 w-4" />
                  <span>{t('navbar.add_furniture')}</span>
                </Link>
                
                <Link
                  to="/ajouter-location"
                  className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium ${
                    isActive('/ajouter-location') ? 'bg-blue-100 text-blue-700' : 'text-gray-600'
                  }`}
                >
                  <Building className="h-4 w-4" />
                  <span>{t('navbar.add_rental')}</span>
                </Link>
              </>
            )}

            {isAuthenticated && isAdmin && (
              <Link
                to="/dashboard"
                className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium ${
                  isActive('/dashboard') ? 'bg-blue-100 text-blue-700' : 'text-gray-600'
                }`}
              >
                <Settings className="h-4 w-4" />
                <span>{t('navbar.dashboard')}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;



