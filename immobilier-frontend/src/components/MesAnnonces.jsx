import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Plus,
  Building,
  Sofa,
  MapPin,
  Euro,
  Eye,
  Calendar,
  Trash2,
  Edit
} from 'lucide-react';
import meubleService from '../services/meubleService';
import locationService from '../services/locationService';
import authService from '../services/authService';

const MesAnnonces = () => {
  const { t } = useTranslation();
  const [locations, setLocations] = useState([]);
  const [meubles, setMeubles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [currentUser] = useState(() => authService.getCurrentUser());

  useEffect(() => {
    if (currentUser) {
      fetchMyListings();
    }
  }, [currentUser]);

  const fetchMyListings = async () => {
    try {
      setLoading(true);
      setError('');
      
      const [locationsResponse, meublesResponse] = await Promise.all([
        locationService.obtenirMesLocations(currentUser.token),
        meubleService.obtenirMesMeubles(currentUser.token)
      ]);
      
      setLocations(locationsResponse.locations || []);
      setMeubles(meublesResponse.meubles || []);
    } catch (error) {
      console.error('Erreur lors du chargement:', error);
      setError(t('my_listings.error_loading_listings'));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMeuble = async (id) => {
    if (window.confirm(t('my_listings.confirm_delete_furniture'))) {
      try {
        await meubleService.supprimerMeuble(id, currentUser.token);
        setMeubles(meubles.filter(meuble => meuble._id !== id));
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        setError(t('my_listings.error_deleting_furniture'));
      }
    }
  };

  const handleDeleteLocation = async (id) => {
    if (window.confirm(t('my_listings.confirm_delete_rental'))) {
      try {
        await locationService.supprimerLocation(id, currentUser.token);
        setLocations(locations.filter(location => location._id !== id));
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
        setError(t('my_listings.error_deleting_rental'));
      }
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(price);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="bg-blue-100 p-3 rounded-full">
            <Building className="h-8 w-8 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-800">{t('my_listings.title')}</h1>
            <p className="text-gray-600">{t('my_listings.description')}</p>
          </div>
        </div>
        
        <div className="flex space-x-2">
          <Link to="/ajouter-location">
            <Button className="flex items-center space-x-2">
              <Plus className="h-4 w-4" />
              <span>{t('my_listings.add_rental')}</span>
            </Button>
          </Link>
          <Link to="/ajouter-meuble">
            <Button variant="outline" className="flex items-center space-x-2">
              <Plus className="h-4 w-4" />
              <span>{t('my_listings.add_furniture')}</span>
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <p className="text-red-600">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Mes Locations */}
      <section>
        <h2 className="text-2xl font-bold text-gray-800 mb-6">{t('my_listings.my_rentals')}</h2>
        
        {locations.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Building className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {t('my_listings.no_rental_published')}
              </h3>
              <p className="text-gray-500 text-center mb-4">
                {t('my_listings.no_rental_published_desc')}
              </p>
              <Link to="/ajouter-location">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  {t('my_listings.publish_first_rental')}
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {locations.map((location) => (
              <Card key={location._id} className="hover:shadow-lg transition-shadow overflow-hidden">
                {/* Image de la location */}
                {location.images && location.images.length > 0 ? (
                  <div className="relative h-48 w-full overflow-hidden">
                    <img 
                      src={`http://localhost:5000/uploads/${location.images[0]}`} 
                      alt={location.titre}
                      className="w-full h-full object-cover"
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
                    <div className="flex flex-col items-end space-y-1">
                      <Badge variant="secondary">{location.type_location}</Badge>
                      <Badge variant={location.disponible ? "default" : "destructive"}>
                        {location.disponible ? t('my_listings.available') : t('my_listings.unavailable')}
                      </Badge>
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
                    <div className="text-2xl font-bold text-blue-600">
                      {formatPrice(location.prix)}
                      <span className="text-sm font-normal text-gray-500">/mois</span>
                    </div>
                    <div className="flex items-center text-gray-500 text-sm">
                      <Eye className="h-4 w-4 mr-1" />
                      <span>{location.vues} {t('my_listings.views')}</span>
                    </div>
                  </div>

                  <div className="flex items-center text-gray-500 text-sm pt-2 border-t">
                    <Calendar className="h-4 w-4 mr-1" />
                    <span>{t('my_listings.published_on')} {formatDate(location.createdAt)}</span>
                  </div>

                  <div className="flex space-x-2 pt-2">
                    <Button size="sm" variant="outline" className="flex-1">
                      <Edit className="h-4 w-4 mr-1" />
                      Modifier
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive" 
                      onClick={() => handleDeleteLocation(location._id)}
                      className="flex-1"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Supprimer
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Mes Meubles */}
      <section>
        <h2 className="text-2xl font-bold text-gray-800 mb-6">{t('my_listings.my_furniture')}</h2>
        
        {meubles.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Sofa className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {t('my_listings.no_furniture_published')}
              </h3>
              <p className="text-gray-500 text-center mb-4">
                {t('my_listings.no_furniture_published_desc')}
              </p>
              <Link to="/ajouter-meuble">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  {t('my_listings.publish_first_furniture')}
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {meubles.map((meuble) => (
              <Card key={meuble._id} className="hover:shadow-lg transition-shadow overflow-hidden">
                {/* Image du meuble */}
                {meuble.image ? (
                  <div className="relative h-48 w-full overflow-hidden">
                    <img 
                      src={`http://localhost:5000/uploads/${meuble.image}`} 
                      alt={meuble.titre}
                      className="w-full h-full object-cover"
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
                    <div className="flex flex-col items-end space-y-1">
                      <Badge variant="secondary">{meuble.type}</Badge>
                      <Badge variant={meuble.vendu ? "destructive" : "default"}>
                        {meuble.vendu ? t('my_listings.sold') : t('my_listings.available')}
                      </Badge>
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
                    <div className="text-2xl font-bold text-green-600">
                      {formatPrice(meuble.prix)}
                    </div>
                    <div className="flex items-center text-gray-500 text-sm">
                      <Eye className="h-4 w-4 mr-1" />
                      <span>{meuble.vues} {t('my_listings.views')}</span>
                    </div>
                  </div>

                  <div className="flex items-center text-gray-500 text-sm pt-2 border-t">
                    <Calendar className="h-4 w-4 mr-1" />
                    <span>{t('my_listings.published_on')} {formatDate(meuble.createdAt)}</span>
                  </div>

                  <div className="flex space-x-2 pt-2">
                    <Button size="sm" variant="outline" className="flex-1">
                      <Edit className="h-4 w-4 mr-1" />
                      Modifier
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive" 
                      onClick={() => handleDeleteMeuble(meuble._id)}
                      className="flex-1"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      Supprimer
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default MesAnnonces;
