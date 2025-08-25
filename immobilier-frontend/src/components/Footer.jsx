import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Building,
  Mail,
  Phone,
  Facebook,
  Twitter,
  Instagram,
  Linkedin
} from 'lucide-react';

const Footer = () => {
  const { t } = useTranslation();

  return (
    <footer className="bg-gray-900 text-white pt-12 pb-6">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Colonne 1 - Logo et description */}
          <div className="md:col-span-1">
            <div className="flex items-center space-x-2 mb-4">
              <Building className="h-8 w-8 text-blue-400" />
              <span className="text-xl font-bold">{t('navbar.immobilier_app')}</span>
            </div>
            <p className="text-gray-400 text-sm">
              {t('footer.description')}
            </p>
          </div>

          {/* Colonne 2 - Liens rapides */}
          <div>
            <h3 className="text-lg font-semibold mb-4">{t('footer.quick_links')}</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-gray-400 hover:text-white transition">
                  {t('footer.home')}
                </Link>
              </li>
              <li>
                <Link to="/rechercher-meubles" className="text-gray-400 hover:text-white transition">
                  {t('footer.furniture')}
                </Link>
              </li>
              <li>
                <Link to="/rechercher-locations" className="text-gray-400 hover:text-white transition">
                  {t('footer.rentals')}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-gray-400 hover:text-white transition">
                  {t('footer.contact')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Colonne 3 - Contact */}
          <div>
            <h3 className="text-lg font-semibold mb-4">{t('footer.contact')}</h3>
            <ul className="space-y-3">
              <li className="flex items-center space-x-2 text-gray-400">
                <Mail className="h-4 w-4" />
                <span>contact@immobilierapp.com</span>
              </li>
              <li className="flex items-center space-x-2 text-gray-400">
                <Phone className="h-4 w-4" />
                <span>+123 456 7890</span>
              </li>
            </ul>
          </div>

          {/* Colonne 4 - Réseaux sociaux */}
          <div>
            <h3 className="text-lg font-semibold mb-4">{t('footer.follow_us')}</h3>
            <div className="flex space-x-4">
              <a href="#" className="text-gray-400 hover:text-white transition">
                <Facebook className="h-5 w-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition">
                <Instagram className="h-5 w-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition">
                <Linkedin className="h-5 w-5" />
              </a>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="border-t border-gray-800 mt-8 pt-6 text-center text-gray-400 text-sm">
          <p>© {new Date().getFullYear()} {t('footer.copyright')}</p>
          <div className="flex justify-center space-x-4 mt-2">
            <Link to="/mentions-legales" className="hover:text-white transition">
              {t('footer.legal_notices')}
            </Link>
            <Link to="/politique-de-confidentialite" className="hover:text-white transition">
              {t('footer.privacy_policy')}
            </Link>
            <Link to="/conditions-generales" className="hover:text-white transition">
              {t('footer.terms_and_conditions')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
