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
import { Sofa, Upload, MapPin, Euro, Map, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import meubleService from '../services/meubleService';

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const AjouterMeuble = () => {
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    titre: '',
    description: '',
    type: '',
    prix: '',
    adresse: '',
    latitude: '',
    longitude: ''
  });
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showMap, setShowMap] = useState(false);
  const [map, setMap] = useState(null);
  const markerRef = useRef(null);
  const navigate = useNavigate();

  const typesMeubles = [
    t('add_furniture.chair'),
    t('add_furniture.table'),
    t('add_furniture.sofa'),
    t('add_furniture.bed'),
    t('add_furniture.wardrobe'),
    t('add_furniture.other')
  ];

  const steps = [
    { id: 1, title: t('add_furniture.step_info'), description: t('add_furniture.step_details') },
    { id: 2, title: t('add_furniture.step_image'), description: t('add_furniture.step_photo') },
    { id: 3, title: t('add_furniture.step_location'), description: t('add_furniture.step_geo') }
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
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (error) setError('');
  };

  const handleTypeChange = (value) => {
    setFormData({
      ...formData,
      type: value
    });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError(t('add_furniture.error_image_size'));
        return;
      }
      setImage(file);
      setError('');
    }
  };

  const toggleMap = () => {
    setShowMap(!showMap);
  };

  const validateStep = (step) => {
    setError('');
    
    switch (step) {
      case 1:
        if (!formData.titre.trim()) {
          setError(t('add_furniture.error_title_required'));
          return false;
        }
        if (!formData.description.trim()) {
          setError(t('add_furniture.error_description_required'));
          return false;
        }
        if (!formData.type) {
          setError(t('add_furniture.error_type_required'));
          return false;
        }
        if (!formData.prix || parseFloat(formData.prix) <= 0) {
          setError(t('add_furniture.error_price_invalid'));
          return false;
        }
        return true;
      
      case 2:
        // L'image est optionnelle, donc toujours valide
        return true;
      
      case 3:
        if (!formData.adresse.trim()) {
          setError(t('add_furniture.error_address_required'));
          return false;
        }
        if (!formData.latitude || !formData.longitude) {
          setError(t('add_furniture.error_location_required'));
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

      if (image) {
        formDataToSend.append('image', image);
      }

      await meubleService.ajouterMeuble(formDataToSend);
      setSuccess(t('add_furniture.success_add_furniture'));

      setTimeout(() => {
        navigate('/mes-annonces');
      }, 2000);
    } catch (error) {
      setError(error.message || t('add_furniture.error_add_furniture'));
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
              <Label htmlFor="titre">{t('add_furniture.title_placeholder').replace('Ex: ', '')} *</Label>
              <Input
                id="titre"
                name="titre"
                placeholder={t('add_furniture.title_placeholder')}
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
                placeholder={t('add_furniture.description_placeholder')}
                value={formData.description}
                onChange={handleChange}
                rows={4}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="type">{t('add_furniture.type_label')} *</Label>
                <Select value={formData.type} onValueChange={handleTypeChange}>
                  <SelectTrigger>
                    <SelectValue placeholder={t('add_furniture.type_placeholder')} />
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
                <Label htmlFor="prix">{t('add_furniture.price_label')} *</Label>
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
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <div className="bg-gray-100 p-8 rounded-lg border-2 border-dashed border-gray-300">
                {image ? (
                  <div className="space-y-4">
                    <img 
                      src={URL.createObjectURL(image)} 
                      alt="Aperçu" 
                      className="max-w-full h-64 object-cover mx-auto rounded-lg"
                    />
                    <p className="text-sm text-gray-600">{t('add_furniture.selected_image')} {image.name}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Upload className="h-12 w-12 text-gray-400 mx-auto" />
                    <div>
                      <p className="text-lg font-medium text-gray-700">{t('add_furniture.add_photo')}</p>
                      <p className="text-sm text-gray-500">{t('add_furniture.optional_recommended')}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="image">{t('add_furniture.photo_label')}</Label>
              <Input
                id="image"
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="w-full"
              />
              <p className="text-sm text-gray-500">
                {t('add_furniture.formats_accepted')}
              </p>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <Label className="text-lg font-semibold">{t('add_furniture.location_label')} *</Label>
              <Button
                type="button"
                variant="outline"
                onClick={toggleMap}
                className="flex items-center space-x-2"
              >
                <Map className="h-4 w-4" />
                <span>{showMap ? t('add_furniture.hide_map') : t('add_furniture.show_map')}</span>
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
                  {t('add_furniture.map_click_instruction')}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="adresse">{t('add_furniture.address_label')} *</Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="adresse"
                  name="adresse"
                  placeholder={t('add_furniture.address_placeholder')}
                  value={formData.adresse}
                  onChange={handleChange}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="latitude">{t('add_furniture.latitude_label')} *</Label>
                <Input
                  id="latitude"
                  name="latitude"
                  type="number"
                  placeholder={t('add_furniture.auto_filled')}
                  value={formData.latitude}
                  onChange={handleChange}
                  step="any"
                  readOnly
                  className="bg-gray-50"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="longitude">{t('add_furniture.longitude_label')} *</Label>
                <Input
                  id="longitude"
                  name="longitude"
                  type="number"
                  placeholder={t('add_furniture.auto_filled')}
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
            <div className="bg-green-100 p-3 rounded-full">
              <Sofa className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <CardTitle className="text-2xl">{t('add_furniture.title')}</CardTitle>
              <CardDescription>
                {t('add_furniture.description')}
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
              <span>{currentStep === 1 ? t('add_furniture.cancel') : t('add_furniture.previous')}</span>
            </Button>

            {currentStep < 3 ? (
              <Button
                type="button"
                onClick={nextStep}
                className="flex items-center space-x-2"
              >
                <span>{t('add_furniture.next')}</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="flex items-center space-x-2"
              >
                <span>{loading ? t('add_furniture.publishing') : t('add_furniture.publish')}</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AjouterMeuble;