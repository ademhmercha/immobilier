import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Building, Upload, MapPin, Euro, Home, Bath, Map, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import locationService from '../services/locationService';

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const AjouterLocation = () => {
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    titre: '',
    description: '',
    adresse: '',
    latitude: '',
    longitude: '',
    nbre_chambres: '',
    nbre_salle_deau: '',
    prix: '',
    type_location: '',
    surface: '',
    meuble: false,
    animaux_acceptes: false
  });
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showMap, setShowMap] = useState(false);
  const [map, setMap] = useState(null);
  const markerRef = useRef(null);
  const navigate = useNavigate();

  const typesLocation = [
    t('add_location.apartment'),
    t('add_location.house'),
    t('add_location.studio'),
    t('add_location.villa'),
    t('add_location.other')
  ];

  const steps = [
    { id: 1, title: t('add_location.step_info'), description: t('add_location.step_details') },
    { id: 2, title: t('add_location.step_images'), description: t('add_location.step_photos') },
    { id: 3, title: t('add_location.step_location'), description: t('add_location.step_geo') }
  ];

  useEffect(() => {
    if (showMap && !map && currentStep === 3) {
      const mapInstance = L.map('map').setView([48.8566, 2.3522], 13);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
      }).addTo(mapInstance);

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            mapInstance.setView([lat, lng], 15);

            if (markerRef.current) {
              markerRef.current.setLatLng([lat, lng]);
            } else {
              markerRef.current = L.marker([lat, lng]).addTo(mapInstance);
            }

            setFormData(prev => ({
              ...prev,
              latitude: lat.toString(),
              longitude: lng.toString()
            }));

            reverseGeocode(lat, lng);
          },
          (error) => {
            console.error('Erreur de géolocalisation:', error);
          }
        );
      }

      mapInstance.on('click', (e) => {
        const { lat, lng } = e.latlng;

        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          markerRef.current = L.marker([lat, lng]).addTo(mapInstance);
        }

        setFormData(prev => ({
          ...prev,
          latitude: lat.toString(),
          longitude: lng.toString()
        }));

        reverseGeocode(lat, lng);
      });

      setMap(mapInstance);
    }

    return () => {
      if (map && currentStep !== 3) {
        map.remove();
        setMap(null);
        markerRef.current = null;
      }
    };
  }, [showMap, currentStep]);

  const reverseGeocode = async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      );
      const data = await response.json();

      if (data && data.display_name) {
        setFormData(prev => ({
          ...prev,
          adresse: data.display_name
        }));
      }
    } catch (error) {
      console.error('Erreur de géocodage inverse:', error);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
    if (error) setError('');
  };

  const handleTypeChange = (value) => {
    setFormData({
      ...formData,
      type_location: value
    });
  };

  const handleCheckboxChange = (name, checked) => {
    setFormData({
      ...formData,
      [name]: checked
    });
  };

  const handleImagesChange = (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 5) {
      setError(t('add_location.error_max_images'));
      return;
    }
    
    const validFiles = files.filter(file => {
      if (file.size > 5 * 1024 * 1024) { // 5MB
        setError(t('add_location.error_image_size'));
        return false;
      }
      return true;
    });
    
    setImages(validFiles);
    setError('');
  };

  const toggleMap = () => {
    setShowMap(!showMap);
  };

  const validateStep = (step) => {
    setError('');
    
    switch (step) {
      case 1:
        if (!formData.titre.trim()) {
          setError(t('add_location.error_title_required'));
          return false;
        }
        if (!formData.description.trim()) {
          setError(t('add_location.error_description_required'));
          return false;
        }
        if (!formData.type_location) {
          setError(t('add_location.error_type_required'));
          return false;
        }
        if (!formData.nbre_chambres || parseInt(formData.nbre_chambres) < 0) {
          setError(t('add_location.error_rooms_invalid'));
          return false;
        }
        if (!formData.nbre_salle_deau || parseInt(formData.nbre_salle_deau) < 0) {
          setError(t('add_location.error_bathrooms_invalid'));
          return false;
        }
        if (!formData.prix || parseFloat(formData.prix) <= 0) {
          setError(t('add_location.error_price_invalid'));
          return false;
        }
        return true;
      
      case 2:
        // Les images sont optionnelles, donc toujours valide
        return true;
      
      case 3:
        if (!formData.adresse.trim()) {
          setError(t('add_location.error_address_required'));
          return false;
        }
        if (!formData.latitude || !formData.longitude) {
          setError(t('add_location.error_location_required'));
          return false;
        }
        return true;
      
      default:
        return true;
    }
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(currentStep + 1);
      if (currentStep === 2) {
        setShowMap(true);
      }
    }
  };

  const prevStep = () => {
    setCurrentStep(currentStep - 1);
    setError('');
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    if (!validateStep(3)) {
      setLoading(false);
      return;
    }

    try {
      const formDataToSend = new FormData();
      Object.keys(formData).forEach(key => {
        formDataToSend.append(key, formData[key]);
      });
      
      images.forEach((image) => {
        formDataToSend.append('images', image);
      });

      await locationService.ajouterLocation(formDataToSend);
      setSuccess(t('add_location.success_add_location'));
      
      setTimeout(() => {
        navigate('/mes-annonces');
      }, 2000);
    } catch (error) {
      setError(error.message || t('add_location.error_add_location'));
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center">
          <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
            currentStep > step.id 
              ? 'bg-green-500 border-green-500 text-white' 
              : currentStep === step.id 
                ? 'bg-blue-500 border-blue-500 text-white' 
                : 'bg-gray-200 border-gray-300 text-gray-500'
          }`}>
            {currentStep > step.id ? <Check className="h-5 w-5" /> : step.id}
          </div>
          <div className="ml-3 text-left">
            <div className={`text-sm font-medium ${
              currentStep >= step.id ? 'text-gray-900' : 'text-gray-500'
            }`}>
              {step.title}
            </div>
            <div className="text-xs text-gray-500">{step.description}</div>
          </div>
          {index < steps.length - 1 && (
            <div className={`w-16 h-0.5 mx-4 ${
              currentStep > step.id ? 'bg-green-500' : 'bg-gray-300'
            }`} />
          )}
        </div>
      ))}
    </div>
  );

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="titre">{t('add_location.title_placeholder').replace('Ex: ', '')} *</Label>
              <Input
                id="titre"
                name="titre"
                placeholder={t('add_location.title_placeholder')}
                value={formData.titre}
                onChange={handleChange}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                name="description"
                placeholder={t('add_location.description_placeholder')}
                value={formData.description}
                onChange={handleChange}
                rows={4}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="type_location">{t('add_location.type_label')} *</Label>
                <Select value={formData.type_location} onValueChange={handleTypeChange}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('add_location.type_placeholder')} />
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
                <Label htmlFor="surface">{t('add_location.surface_label')}</Label>
                <Input
                  id="surface"
                  name="surface"
                  type="number"
                  placeholder="0"
                  value={formData.surface}
                  onChange={handleChange}
                  min="0"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nbre_chambres">{t('add_location.rooms_label')} *</Label>
                <div className="relative">
                  <Home className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="nbre_chambres"
                    name="nbre_chambres"
                    type="number"
                    placeholder="0"
                    value={formData.nbre_chambres}
                    onChange={handleChange}
                    className="pl-10"
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="nbre_salle_deau">{t('add_location.bathrooms_label')} *</Label>
                <div className="relative">
                  <Bath className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="nbre_salle_deau"
                    name="nbre_salle_deau"
                    type="number"
                    placeholder="0"
                    value={formData.nbre_salle_deau}
                    onChange={handleChange}
                    className="pl-10"
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="prix">{t('add_location.rent_label')} *</Label>
                <div className="relative">
                  <Euro className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="prix"
                    name="prix"
                    type="number"
                    placeholder="0"
                    value={formData.prix}
                    onChange={handleChange}
                    className="pl-10"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <Label>{t('add_location.options_label')}</Label>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="meuble"
                  checked={formData.meuble}
                  onCheckedChange={(checked) => handleCheckboxChange('meuble', checked)}
                />
                <Label htmlFor="meuble">{t('add_location.furnished')}</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="animaux_acceptes"
                  checked={formData.animaux_acceptes}
                  onCheckedChange={(checked) => handleCheckboxChange('animaux_acceptes', checked)}
                />
                <Label htmlFor="animaux_acceptes">{t('add_location.pets_allowed')}</Label>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <div className="bg-gray-100 p-8 rounded-lg border-2 border-dashed border-gray-300">
                {images.length > 0 ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {images.slice(0, 6).map((image, index) => (
                        <img 
                          key={index}
                          src={URL.createObjectURL(image)} 
                          alt={`Aperçu ${index + 1}`} 
                          className="w-full h-32 object-cover rounded-lg"
                        />
                      ))}
                    </div>
                    <p className="text-sm text-gray-600">
                      {images.length} {t('add_location.selected_images')}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Upload className="h-12 w-12 text-gray-400 mx-auto" />
                    <div>
                      <p className="text-lg font-medium text-gray-700">{t('add_location.add_photos')}</p>
                      <p className="text-sm text-gray-500">{t('add_location.optional_recommended')}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="images">{t('add_location.photos_label')}</Label>
              <Input
                id="images"
                type="file"
                accept="image/*"
                multiple
                onChange={handleImagesChange}
                className="w-full"
              />
              <p className="text-sm text-gray-500">
                {t('add_location.formats_accepted')}
              </p>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <Label className="text-lg font-semibold">{t('add_location.location_label')} *</Label>
              <Button
                type="button"
                variant="outline"
                onClick={toggleMap}
                className="flex items-center space-x-2"
              >
                <Map className="h-4 w-4" />
                <span>{showMap ? t('add_location.hide_map') : t('add_location.show_map')}</span>
              </Button>
            </div>

            {showMap && (
              <div className="space-y-4">
                <div
                  id="map"
                  style={{ height: '400px', width: '100%' }}
                  className="rounded-lg border"
                ></div>
                <p className="text-sm text-gray-600">
                  {t('add_location.map_click_instruction')}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="adresse">{t('add_location.address_label')} *</Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="adresse"
                  name="adresse"
                  placeholder={t('add_location.address_placeholder')}
                  value={formData.adresse}
                  onChange={handleChange}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="latitude">{t('add_location.latitude_label')} *</Label>
                <Input
                  id="latitude"
                  name="latitude"
                  type="number"
                  placeholder={t('add_location.auto_filled')}
                  value={formData.latitude}
                  onChange={handleChange}
                  step="any"
                  readOnly
                  className="bg-gray-50"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="longitude">{t('add_location.longitude_label')} *</Label>
                <Input
                  id="longitude"
                  name="longitude"
                  type="number"
                  placeholder={t('add_location.auto_filled')}
                  value={formData.longitude}
                  onChange={handleChange}
                  step="any"
                  readOnly
                  className="bg-gray-50"
                  required
                />
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-4">
            <div className="bg-blue-100 p-3 rounded-full">
              <Building className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <CardTitle className="text-2xl">{t('add_location.title')}</CardTitle>
              <CardDescription>
                {t('add_location.description')}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {renderStepIndicator()}

          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="mb-6">
              <AlertDescription className="text-green-600">{success}</AlertDescription>
            </Alert>
          )}

          {renderStepContent()}

          <div className="flex justify-between pt-8">
            <Button
              type="button"
              variant="outline"
              onClick={currentStep === 1 ? () => navigate('/mes-annonces') : prevStep}
              className="flex items-center space-x-2"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{currentStep === 1 ? t('add_location.cancel') : t('add_location.previous')}</span>
            </Button>

            {currentStep < 3 ? (
              <Button
                type="button"
                onClick={nextStep}
                className="flex items-center space-x-2"
              >
                <span>{t('add_location.next')}</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center space-x-2"
              >
                <span>{loading ? t('add_location.publishing') : t('add_location.publish')}</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AjouterLocation;
