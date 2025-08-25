import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Search,
  Plus,
  Building,
  Sofa,
  MapPin,
  Euro,
  Eye,
  Phone,
  Mail,
  User,
  UserPlus
} from 'lucide-react';
import meubleService from '../services/meubleService';
import locationService from '../services/locationService';
import authService from '../services/authService';

const Home = () => {
  const { t } = useTranslation();
  const [meubles, setMeubles] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const isAuthenticated = authService.isAuthenticated();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [meublesResponse, locationsResponse] = await Promise.all([
          meubleService.obtenirMeubles(1, 6),
          locationService.obtenirLocations(1, 6)
        ]);
        
        setMeubles(meublesResponse.meubles || []);
        setLocations(locationsResponse.locations || []);
      } catch (error) {
        console.error('Erreur lors du chargement des données:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(price);
  };

  const handleChatClick = (userId) => {
    if (isAuthenticated) {
      navigate(`/chat?userId=${userId}`);
    } else {
      navigate('/login');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative text-center py-20 text-white rounded-lg overflow-hidden">
        {/* Image de fond avec overlay */}
        <div className="absolute inset-0 z-0">
          <img 
            src="/images/hero-bg.jpg" 
            alt="Beautiful home" 
            className="w-full h-full object-cover brightness-90"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-blue-900/50 to-purple-900/50"></div>
        </div>
        
        <div className="relative z-10 max-w-4xl mx-auto px-4">
          <h1 className="text-4xl md:text-6xl font-bold mb-6 drop-shadow-lg">
            {t('home_page.hero_title_part1')}{' '}
            <span className="text-yellow-300">{t('home_page.hero_title_part2')}</span>
          </h1>
          <p className="text-xl md:text-2xl mb-8 opacity-90 drop-shadow-md">
            {t('home_page.hero_subtitle')}
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/rechercher-locations">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                <Search className="mr-2 h-5 w-5" />
                {t('home_page.search_rental')}
              </Button>
            </Link>
            <Link to="/rechercher-meubles">
              <Button size="lg" variant="outline" className="w-full sm:w-auto bg-white text-blue-600 hover:bg-gray-100">
                <Sofa className="mr-2 h-5 w-5" />
                {t('home_page.browse_furniture')}
              </Button>
            </Link>
          </div>

          {isAuthenticated && (
            <div className="mt-8 pt-8 border-t border-white/20">
              <p className="text-lg mb-4">{t('home_page.offer_something')}</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link to="/ajouter-location">
                  <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                    <Plus className="mr-2 h-5 w-5" />
                    {t('home_page.publish_rental')}
                  </Button>
                </Link>
                <Link to="/ajouter-meuble">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto bg-white text-blue-600 hover:bg-gray-100">
                    <Plus className="mr-2 h-5 w-5" />
                    {t('home_page.sell_furniture')}
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Locations récentes */}
      <section>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-gray-800">{t('home_page.recent_rentals')}</h2>
          <Link to="/rechercher-locations">
            <Button variant="outline">
              {t('home_page.view_all_rentals')}
              <Search className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {locations.map((location) => (
            <Card key={location._id} className="hover:shadow-lg transition-shadow overflow-hidden">
              {/* Image de la location */}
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
                  {location.images.length > 1 && (
                    <div className="absolute top-2 right-2 bg-black bg-opacity-60 text-white px-2 py-1 rounded text-sm">
                      +{location.images.length - 1}
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-48 w-full bg-gray-200 flex items-center justify-center">
                  <Building className="h-12 w-12 text-gray-400" />
                </div>
              )}
              
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg line-clamp-2">{location.titre}</CardTitle>
                  <Badge variant="secondary">{location.type_location}</Badge>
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
                    <span>{location.nbre_chambres} {t('home_page.rooms_short')}</span>
                    <span>{location.nbre_salle_deau} {t('home_page.bathrooms_short')}</span>
                    {location.surface && <span>{location.surface}m²</span>}
                  </div>
                  <div className="flex items-center text-gray-500 text-sm">
                    <Eye className="h-4 w-4 mr-1" />
                    <span>{location.vues}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-2 border-t">
                  <div className="text-2xl font-bold text-blue-600">
                    {formatPrice(location.prix)}
                    <span className="text-sm font-normal text-gray-500">{t('home_page.per_month_short')}</span>
                  </div>
                  
                  {location.user && (
                    <div className="flex items-center space-x-2 text-sm text-gray-600">
                      <User className="h-4 w-4" />
                      <span>{location.user.name}</span>
                    </div>
                  )}
                </div>

                {location.user && (
                  <div className="flex space-x-2 pt-2">
                    
                    {location.user.email && (
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="flex-1"
                        onClick={() => handleChatClick(location.user._id)}
                      >
                        <Mail className="h-4 w-4 mr-1" />
                        {t('home_page.email')}
                      </Button>
                    )}
                    <Link to={`/locations/${location._id}`} className="flex-1">
                      <Button size="sm" className="w-full">
                        Détails
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Meubles récents */}
      <section>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100">{t('home_page.recent_furniture')}</h2>
          <Link to="/rechercher-meubles">
            <Button variant="outline">
              {t('home_page.view_all_furniture')}
              <Sofa className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {meubles.map((meuble) => (
            <Card key={meuble._id} className="hover:shadow-lg transition-shadow overflow-hidden">
              {/* Image du meuble */}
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
                  <div className="hidden w-full h-full bg-gray-200 dark:bg-gray-700 items-center justify-center">
                    <Sofa className="h-12 w-12 text-gray-400" />
                  </div>
                </div>
              ) : (
                <div className="h-48 w-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                  <Sofa className="h-12 w-12 text-gray-400" />
                </div>
              )}
              
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-lg line-clamp-2">{meuble.titre}</CardTitle>
                  <Badge variant="secondary">{meuble.type}</Badge>
                </div>
                <div className="flex items-center text-gray-600 dark:text-gray-300 text-sm">
                  <MapPin className="h-4 w-4 mr-1" />
                  <span className="line-clamp-1">{meuble.adresse}</span>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-3">
                <CardDescription className="line-clamp-2">
                  {meuble.description}
                </CardDescription>
                
                <div className="flex justify-between items-center">
                  <div className="text-2xl font-bold text-green-600">
                    {formatPrice(meuble.prix)}
                  </div>
                  <div className="flex items-center text-gray-500 dark:text-gray-400 text-sm">
                    <Eye className="h-4 w-4 mr-1" />
                    <span>{meuble.vues}</span>
                  </div>
                </div>

                {meuble.user && (
                  <div className="flex justify-between items-center pt-2 border-t">
                    <div className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300">
                      <User className="h-4 w-4" />
                      <span>{meuble.user.name}</span>
                    </div>
                    
                    <div className="flex space-x-2">
                      {meuble.user.phone && (
                        <Button size="sm" variant="outline">
                          <Phone className="h-4 w-4" />
                        </Button>
                      )}
                      {meuble.user.email && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleChatClick(meuble.user._id)}
                        >
                          <Mail className="h-4 w-4" />
                        </Button>
                      )}
                      <Link to={`/meubles/${meuble._id}`}>
                        <Button size="sm">
                          Détails
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Call to Action */}
      {!isAuthenticated && (
        <section className="text-center py-12 bg-gray-100 dark:bg-gray-800 rounded-lg">
          <h2 className="text-3xl font-bold text-gray-800 mb-4">
            {t('home_page.join_community')}
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            {t('home_page.join_community_subtitle')}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register">
              <Button size="lg" className="w-full sm:w-auto">
                <UserPlus className="mr-2 h-5 w-5" />
                {t('home_page.create_account')}
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="outline" className="w-full sm:w-auto">
                {t('home_page.login')}
              </Button>
            </Link>
          </div>
        </section>
      )}
    </div>
  );
};

export default Home;