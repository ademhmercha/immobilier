import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Search, 
  Sofa, 
  MapPin, 
  Euro,
  Eye,
  Phone,
  Mail,
  User,
  Filter,
  Check
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import meubleService from '../services/meubleService';
import authService from '../services/authService';
import api from '../services/api';

const RechercherMeubles = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [meubles, setMeubles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    q: '',
    type: '',
    prixMin: '',
    prixMax: '',
    sortByViews: false
  });

  const typesMeubles = [
    t('search_furniture.all_types'),
    t('add_furniture.chair'),
    t('add_furniture.table'),
    t('add_furniture.sofa'),
    t('add_furniture.bed'),
    t('add_furniture.wardrobe'),
    t('add_furniture.other')
  ];

  useEffect(() => {
    fetchMeubles();
  }, []);

  const fetchMeubles = async (searchFilters = {}) => {
    try {
      setLoading(true);
      setError('');
      
      const params = Object.keys(searchFilters).length > 0 ? searchFilters : {};
      const response = Object.keys(params).length > 0 
        ? await meubleService.rechercherMeubles(params)
        : await meubleService.obtenirMeubles(1, 50);
      
      setMeubles(response.meubles || []);
    } catch (error) {
      console.error('Erreur lors de la recherche:', error);
      setError(t('search_furniture.error_search'));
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

  const handleSearch = (e) => {
    e.preventDefault();
    const searchParams = {};
    
    if (filters.q.trim()) searchParams.q = filters.q.trim();
    if (filters.type && filters.type !== t('search_furniture.all_types')) searchParams.type = filters.type;
    if (filters.prixMin) searchParams.prixMin = filters.prixMin;
    if (filters.prixMax) searchParams.prixMax = filters.prixMax;
    if (filters.sortByViews) searchParams.sortByViews = 'desc';
    
    fetchMeubles(searchParams);
  };

  const handleReset = () => {
    setFilters({
      q: '',
      type: '',
      prixMin: '',
      prixMax: '',
      sortByViews: false
    });
    fetchMeubles();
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
        <div className="bg-green-100 p-3 rounded-full">
          <Sofa className="h-8 w-8 text-green-600" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-gray-800">{t('search_furniture.title')}</h1>
          <p className="text-gray-600">{t('search_furniture.description')}</p>
        </div>
      </div>

      {/* Filtres de recherche */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>{t('search_furniture.filters')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="search">{t('search_furniture.search_label')}</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="search"
                    placeholder={t('search_furniture.search_placeholder')}
                    value={filters.q}
                    onChange={(e) => handleFilterChange('q', e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>{t('search_furniture.furniture_type')}</Label>
                <Select 
                  value={filters.type} 
                  onValueChange={(value) => handleFilterChange('type', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t('search_furniture.all_types')} />
                  </SelectTrigger>
                  <SelectContent>
                    {typesMeubles.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="prixMin">{t('search_furniture.min_price')}</Label>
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
                <Label htmlFor="prixMax">{t('search_furniture.max_price')}</Label>
                <div className="relative">
                  <Euro className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="prixMax"
                    type="number"
                    placeholder="1000"
                    value={filters.prixMax}
                    onChange={(e) => handleFilterChange('prixMax', e.target.value)}
                    className="pl-10"
                    min="0"
                  />
                </div>
              </div>
            </div>

            <div className="flex space-x-4">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="sortByViews" 
                  checked={filters.sortByViews}
                  onCheckedChange={(checked) => handleFilterChange('sortByViews', checked)}
                />
                <Label htmlFor="sortByViews">{t('search_furniture.most_viewed')}</Label>
              </div>
              <Button type="submit" disabled={loading} className="flex items-center space-x-2">
                <Search className="h-4 w-4" />
                <span>{loading ? t('search_furniture.searching') : t('search_furniture.search_button')}</span>
              </Button>
              <Button type="button" variant="outline" onClick={handleReset}>
                {t('search_furniture.reset_button')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Résultats */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            {t('search_furniture.results')} ({meubles.length} {meubles.length !== 1 ? t('search_furniture.furniture_plural') : t('search_furniture.furniture_singular')})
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
        ) : meubles.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Sofa className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {t('search_furniture.no_furniture_found')}
              </h3>
              <p className="text-gray-500 text-center">
                {t('search_furniture.no_furniture_found_desc')}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {meubles.map((meuble) => (
              <Card key={meuble._id} className="hover:shadow-lg transition-shadow overflow-hidden group">
                <div className="relative">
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
                </div>
                
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg line-clamp-2">{meuble.titre}</CardTitle>
                    <Badge variant="secondary">{meuble.type}</Badge>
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
                      <span>{meuble.vues || 0}</span>
                    </div>
                  </div>

                  {meuble.user && (
                    <div className="pt-2 border-t">
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center space-x-2 text-sm text-gray-600">
                          <User className="h-4 w-4" />
                          <span>{meuble.user.name}</span>
                        </div>
                      </div>
                      
                      <div className="flex space-x-2">
                      
                        {meuble.user.email && (
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="flex-1"
                            onClick={() => handleChatClick(meuble.user._id)}
                          >
                            <Mail className="h-4 w-4 mr-1" />
                            {t('search_furniture.email')}
                          </Button>
                        )}
                        <Link to={`/meubles/${meuble._id}`} className="flex-1">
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

export default RechercherMeubles;