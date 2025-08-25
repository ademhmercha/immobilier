import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { LogIn, Mail, Lock, Eye, EyeOff, Home } from 'lucide-react';
import authService from '../services/authService';
import banReportService from '../services/banReportService';

const Login = ({ onLogin }) => {
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isBanned, setIsBanned] = useState(false);
  const [appealReason, setAppealReason] = useState('');
  const [appealSubmitting, setAppealSubmitting] = useState(false);
  const [appealSuccess, setAppealSuccess] = useState('');
  const [appealError, setAppealError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setIsBanned(false);
    setAppealSuccess('');
    setAppealError('');

    try {
      const response = await authService.login(formData.email, formData.password);
      onLogin(response);
      navigate('/');
    } catch (error) {
      const msg = error.message || t('login.error_login');
      setError(msg);
      if (error.status === 403 || /banni/i.test(msg)) {
        setIsBanned(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitAppeal = async () => {
    setAppealSubmitting(true);
    setAppealSuccess('');
    setAppealError('');
    try {
      if (!formData.email) throw new Error('Veuillez saisir votre email.');
      if (!appealReason.trim()) throw new Error('Merci d’indiquer une raison.');
      const res = await banReportService.submit({ email: formData.email, reason: appealReason.trim() });
      setAppealSuccess(res.message || 'Votre demande a été envoyée. Nous reviendrons vers vous.');
      setAppealReason('');
    } catch (e) {
      setAppealError(e?.message || e?.response?.data?.message || 'Erreur lors de l’envoi de la demande.');
    } finally {
      setAppealSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-blue-50 to-gray-100 py-12 px-4 sm:px-6 lg:px-8">
      {/* FIX: The original code was missing a closing tag for this div */}
      <div className="grid md:grid-cols-2 gap-8 max-w-6xl w-full bg-white rounded-xl shadow-lg overflow-hidden">
        {/* Image Section */}
        <div className="hidden md:block relative">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-50 to-blue-100 opacity-20"></div>
          <img 
            src="/images/hero-bg.jpg" 
            alt="Décoration intérieure" 
            className="w-full h-full object-cover"
          />
        </div>
        
        {/* Login Form */}
        <div className="p-8">
          <Card className="border-0 shadow-none">
            <CardHeader>
              <div className="flex items-center justify-center mb-4">
                <div className="bg-blue-100 p-3 rounded-full">
                  <LogIn className="h-6 w-6 text-blue-600" />
                </div>
              </div>
              <CardTitle className="text-2xl text-center">Connexion</CardTitle>
              <CardDescription className="text-center">
                Connectez-vous pour accéder à votre compte
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email">{t('login.email')}</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      placeholder={t('login.placeholder_email')}
                      value={formData.email}
                      onChange={handleChange}
                      className="pl-10"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">{t('login.password')}</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder={t('login.placeholder_password')}
                      value={formData.password}
                      onChange={handleChange}
                      className="pl-10 pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>{t('login.logging_in')}</span>
                    </div>
                  ) : (
                    t('login.login_button')
                  )}
                </Button>
              </form>

              {isBanned && (
                <div className="mt-6 p-4 border rounded-md bg-yellow-50">
                  <h4 className="font-semibold text-yellow-800 mb-2">Votre compte est banni</h4>
                  <p className="text-sm text-yellow-800 mb-3">Si vous pensez qu’il s’agit d’une erreur, vous pouvez soumettre une demande de réexamen ci-dessous.</p>
                  {appealSuccess && (
                    <Alert className="mb-3">
                      <AlertDescription>{appealSuccess}</AlertDescription>
                    </Alert>
                  )}
                  {appealError && (
                    <Alert variant="destructive" className="mb-3">
                      <AlertDescription>{appealError}</AlertDescription>
                    </Alert>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="appeal">Expliquez-nous la situation</Label>
                    <textarea
                      id="appeal"
                      className="w-full border rounded-md p-2 min-h-[100px] focus:outline-none focus:ring"
                      placeholder="Décrivez la raison de votre demande"
                      value={appealReason}
                      onChange={(e) => setAppealReason(e.target.value)}
                    />
                  </div>
                  <Button onClick={handleSubmitAppeal} disabled={appealSubmitting} className="mt-3 w-full">
                    {appealSubmitting ? 'Envoi…' : 'Envoyer la demande de réexamen'}
                  </Button>
                </div>
              )}

              <div className="mt-6 text-center">
                <div className="text-center text-sm text-gray-500 mt-4 space-y-2">
                  <div>
                    {t('login.no_account')}{' '}
                    <Link to="/register" className="text-blue-600 hover:underline">
                      {t('login.create_account')}
                    </Link>
                  </div>
                  <div>
                    <Link to="/forgot-password" className="text-blue-600 hover:underline">
                      Mot de passe oublié ?
                    </Link>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Login;
