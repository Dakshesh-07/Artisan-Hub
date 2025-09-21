import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
//
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ProductProvider } from './context/ProductContext';
import { useLanguage } from './hooks/useLanguage';
import { useAuth } from './hooks/useAuth';
import ArtisanDashboard from './pages/ArtisanDashboard';
import Navigation from './components/Navigation';
import LanguageSelector from './components/LanguageSelector';
import Landing from './pages/Landing';
import LanguagePage from './pages/LanguagePage';
import InitialAuth from './components/InitialAuth';
import Home from './pages/Home';
import Profile from './pages/Profile';
import AIAssistant from './pages/AIAssistant';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import './App.css';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  return children;
}

function AppInner() {
  useLanguage();
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  

  // Step 2: Auth overlay (ensure URL becomes /auth for clarity)
  if (!isAuthenticated) {
    if (location.pathname === '/auth') {
      return <InitialAuth />;
    }
    if (location.pathname === '/language') {
      return <LanguagePage />;
    }
    // default unauthenticated landing
    return <Landing />;
  }

  // Ensure all authenticated users land on the professional dashboard by default
  if (isAuthenticated && (location.pathname === '/' || location.pathname === '/home' || location.pathname === '/auth' || location.pathname === '/language')) {
    return <Navigate to="/artisan" replace />;
  }

  // For any authenticated user, the /artisan space renders the professional dashboard (and hides global nav)
  if (location.pathname.startsWith('/artisan')) {
    return (
      <div className="app artisan-mode">
        <Routes>
          <Route path="/artisan" element={<ProtectedRoute><ArtisanDashboard /></ProtectedRoute>} />
          <Route path="/artisan/*" element={<ProtectedRoute><ArtisanDashboard /></ProtectedRoute>} />
          {/* Fallback to artisan root for unknown subpaths within artisan space */}
          <Route path="*" element={<Navigate to="/artisan" replace />} />
        </Routes>
      </div>
    );
  }

  // Step 3: Main app (authenticated)
  return (
    <div className="app">
  {isAuthenticated && !location.pathname.startsWith('/artisan') && <Navigation />}
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/language" element={<LanguagePage />} />
          {/* The following is retained for legacy but will auto-redirect to /artisan when authenticated */}
          <Route path="/home" element={<Landing />} />
          <Route path="/auth" element={<Navigate to="/" replace />} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/ai" element={<ProtectedRoute><AIAssistant /></ProtectedRoute>} />
          <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
          <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function AppContent(){
  return (
    <Router>
      <AppInner />
    </Router>
  );
}

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <CartProvider>
          <ProductProvider>
            <AppContent />
          </ProductProvider>
        </CartProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
