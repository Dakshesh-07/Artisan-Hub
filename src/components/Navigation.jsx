import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../hooks/useAuth';
import { useCart } from '../hooks/useCart';
import { Home, User, ShoppingCart, Bot, Globe } from 'lucide-react';
import './Navigation.css';

const Navigation = () => {
  const { t, language, changeLanguage } = useLanguage();
  const { isAuthenticated, logout } = useAuth();
  const { cartCount } = useCart();
  const location = useLocation();

  const handleLanguageChange = (e) => {
    changeLanguage(e.target.value);
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <nav className="navigation">
      <div className="nav-container">
        <div className="nav-brand">
          <h2>ArtisanHub</h2>
        </div>
        
        <div className="nav-links">
          <Link 
            to="/" 
            className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
          >
            <Home size={20} />
            <span>{t('home')}</span>
          </Link>
          {isAuthenticated && (
            <Link 
              to="/artisan" 
              className={`nav-link ${location.pathname.startsWith('/artisan') ? 'active' : ''}`}
            >
              <Home size={20} />
              <span>{t('dashboard')}</span>
            </Link>
          )}
          
          <Link 
            to="/ai" 
            className={`nav-link ${location.pathname === '/ai' ? 'active' : ''}`}
          >
            <Bot size={20} />
            <span>{t('ai')}</span>
          </Link>
          
          {isAuthenticated ? (
            <>
              <Link 
                to="/profile" 
                className={`nav-link ${location.pathname === '/profile' ? 'active' : ''}`}
              >
                <User size={20} />
                <span>{t('profile')}</span>
              </Link>
              <button className="nav-link logout-btn" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <Link 
              to="/auth" 
              className={`nav-link ${location.pathname === '/auth' ? 'active' : ''}`}
            >
              <User size={20} />
              <span>{t('auth')}</span>
            </Link>
          )}
          
          <Link
            to="/cart"
            className={`nav-link cart-link ${location.pathname === '/cart' ? 'active' : ''}`}
          >
            <ShoppingCart size={20} />
            <span>{t('cart')}</span>
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </Link>
        </div>
        
        <div className="nav-controls">
          <div className="language-selector">
            <Globe size={16} />
            <select value={language} onChange={handleLanguageChange}>
              <option value="en">English</option>
              <option value="hi">हिंदी</option>
              <option value="es">Español</option>
            </select>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
