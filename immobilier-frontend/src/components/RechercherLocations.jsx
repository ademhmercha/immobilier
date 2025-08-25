import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import authService from '../services/authService';
import { 
  Search, 
  Building, 
  MapPin, 
  Euro,
  Eye,
  Phone,
  Mail,
  User,
  Filter,
  Home,
  Bath
} from 'lucide-react';
import locationService from '../services/locationService';

const RechercherLocations = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    q: '',
    type_location: '',
    prixMin: '',
    prixMax: '',
    nbre_chambres_min: '',
    nbre_chambres_max: '',
    meuble: false,
    animaux_acceptes: false,
    sortByViews: false
  });

  const typesLocation = [
    t('search_locations.all_types'),
    t('add_location.apartment'),
    t('add_location.house'),
    t('add_location.studio'),
    t('add_location.villa'),
    t('add_location.other')
  ];

  useEffect(() => {
    fetchLocations();
  }, []);

  const fetchLocations = async (searchFilters = {}) => {
    try {
      setLoading(true);
      setError('');
      
      const params = Object.keys(searchFilters).length > 0 ? searchFilters : {};
      const response = Object.keys(params).length > 0 
        ? await locationService.rechercherLocations(params)
        : await locationService.obtenirLocations(1, 50);
      
      setLocations(response.locations || []);
    } catch (error) {
      console.error('Erreur lors de la recherche:', error);
      setError(t('search_locations.error_search'));
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (name, value) => {
    setFilters({
      ...filters,
      [name]: value
    });
  };

  const handleCheckboxChange = (name, checked) => {
    setFilters({
      ...filters,
      [name]: checked
    });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const searchParams = {};
    
    if (filters.q.trim()) searchParams.q = filters.q.trim();
    if (filters.type_location && filters.type_location !== t('search_locations.all_types')) searchParams.type_location = filters.type_location;
    if (filters.prixMin) searchParams.prixMin = filters.prixMin;
    if (filters.prixMax) searchParams.prixMax = filters.prixMax;
    if (filters.nbre_chambres_min) searchParams.nbre_chambres_min = filters.nbre_chambres_min;
    if (filters.nbre_chambres_max) searchParams.nbre_chambres_max = filters.nbre_chambres_max;
    if (filters.meuble) searchParams.meuble = 'true';
    if (filters.animaux_acceptes) searchParams.animaux_acceptes = 'true';
    if (filters.sortByViews) searchParams.sortByViews = 'desc';
    
    fetchLocations(searchParams);
  };

  const handleReset = () => {
    setFilters({
      q: '',
      type_location: '',
      prixMin: '',
      prixMax: '',
      nbre_chambres_min: '',
      nbre_chambres_max: '',
      meuble: false,
      animaux_acceptes: false,
      sortByViews: false
    });
    fetchLocations();
  };

  const handleChatClick = (userId) => {
    if (authService.isAuthenticated()) {
      navigate(`/chat?userId=${userId}`);
    } else {
      navigate('/login');
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(price);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <div className="bg-blue-100 p-3 rounded-full">
          <Building className="h-8 w-8 text-blue-600" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-800">{t('search_locations.title')}</h1>
          <p className="text-gray-600">{t('search_locations.description')}</p>
        </div>
      </div>

      {/* Filtres de recherche */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>{t('search_locations.filters')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="search">{t('search_locations.search_label')}</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="search"
                    placeholder={t('search_locations.search_placeholder')}
                    value={filters.q}
                    onChange={(e) => handleFilterChange('q', e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>{t('search_locations.property_type')}</Label>
                <Select 
                  value={filters.type_location} 
                  onValueChange={(value) => handleFilterChange('type_location', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t('search_locations.all_types')} />
                  </SelectTrigger>
                  <SelectContent>
                    {typesLocation.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="prixMin">{t('search_locations.min_price')}</Label>
                <div className="relative">
                  <Euro className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="prixMin"
                    type="number"
                    placeholder="0"
                    value={filters.prixMin}
                    onChange={(e) => handleFilterChange('prixMin', e.target.value)}
                    className="pl-10"
                    min="0"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="prixMax">{t('search_locations.max_price')}</Label>
                <div className="relative">
                  <Euro className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="prixMax"
                    type="number"
                    placeholder="2000"
                    value={filters.prixMax}
                    onChange={(e) => handleFilterChange('prixMax', e.target.value)}
                    className="pl-10"
                    min="0"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="chambresMin">{t('search_locations.min_rooms')}</Label>
                <div className="relative">
                  <Home className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="chambresMin"
                    type="number"
                    placeholder="0"
                    value={filters.nbre_chambres_min}
                    onChange={(e) => handleFilterChange('nbre_chambres_min', e.target.value)}
                    className="pl-10"
                    min="0"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="chambresMax">{t('search_locations.max_rooms')}</Label>
                <div className="relative">
                  <Home className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="chambresMax"
                    type="number"
                    placeholder="5"
                    value={filters.nbre_chambres_max}
                    onChange={(e) => handleFilterChange('nbre_chambres_max', e.target.value)}
                    className="pl-10"
                    min="0"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-6 items-center">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="meuble"
                  checked={filters.meuble}
                  onCheckedChange={(checked) => handleCheckboxChange('meuble', checked)}
                />
                <Label htmlFor="meuble">{t('search_locations.furnished')}</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="animaux_acceptes"
                  checked={filters.animaux_acceptes}
                  onCheckedChange={(checked) => handleCheckboxChange('animaux_acceptes', checked)}
                />
                <Label htmlFor="animaux_acceptes">{t('search_locations.pets_allowed')}</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="sortByViews" 
                  checked={filters.sortByViews}
                  onCheckedChange={(checked) => handleFilterChange('sortByViews', checked)}
                />
                <Label htmlFor="sortByViews">{t('search_locations.most_viewed')}</Label>
              </div>
            </div>

            <div className="flex space-x-4 pt-2">
              <Button type="submit" className="px-6" disabled={loading}>
                <Search className="mr-2 h-4 w-4" />
                {loading ? t('common.searching') : t('search_locations.search_button')}
              </Button>
              <Button type="button" variant="outline" onClick={handleReset} className="px-6">
                {t('search_locations.reset_button')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Résultats */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            {t('search_locations.results')} ({locations.length} {locations.length !== 1 ? t('search_locations.location_plural') : t('search_locations.location_singular')})
          </h2>
        </div>

        {error && (
          <Card className="mb-6">
            <CardContent className="pt-6">
              <p className="text-red-600">{error}</p>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
          </div>
        ) : locations.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Building className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {t('search_locations.no_location_found')}
              </h3>
              <p className="text-gray-500 text-center">
                {t('search_locations.no_location_found_desc')}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {locations.map((location) => (
              <Card key={location._id} className="hover:shadow-lg transition-shadow overflow-hidden">
                {/* --- MODIFICATION START --- */}
                {location.images && location.images.length > 0 ? (
                  <div className="relative h-48 w-full overflow-hidden">
                    <img 
                      src={`http://localhost:5000/uploads/${location.images[0]}`} 
                      alt={location.titre}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      onError={(e ) => {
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
                {/* --- MODIFICATION END --- */}
                
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg line-clamp-2">{location.titre}</CardTitle>
                    <div className="flex flex-col items-end space-y-1">
                      <Badge variant="secondary">{location.type_location}</Badge>
                      {location.meuble && <Badge variant="outline">{t('search_locations.furnished_badge')}</Badge>}
                      {location.animaux_acceptes && <Badge variant="outline">{t('search_locations.pets_ok_badge')}</Badge>}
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
                      <span className="flex items-center">
                        <Home className="h-4 w-4 mr-1" />
                        {location.nbre_chambres}
                      </span>
                      <span className="flex items-center">
                        <Bath className="h-4 w-4 mr-1" />
                        {location.nbre_salle_deau}
                      </span>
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
                      <span className="text-sm font-normal text-gray-500">/mois</span>
                    </div>
                  </div>

                  {location.user && (
                    <div className="pt-2 border-t">
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <User className="h-4 w-4" />
                          <span>{location.user.name}</span>
                        </div>
                      </div>
                      
                      <div className="flex space-x-2 pt-2">
                       
                        {location.user.email && (
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="flex-1"
                            onClick={() => handleChatClick(location.user._id)}
                          >
                            <Mail className="h-4 w-4 mr-1" />
                            {t('search_locations.email')}
                          </Button>
                        )}
                        <Link to={`/locations/${location._id}`} className="flex-1">
                          <Button size="sm" className="w-full">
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
        )}
      </div>
    </div>
  );
};

export default RechercherLocations;
